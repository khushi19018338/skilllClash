from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError
from database import get_db
from models import Resume, JobTarget, LearningPath
from schemas import LearningPathOut
from services.gap_engine import compute_gap
import logging
from services.path_generator import generate_path
from models import LearningPath, Resume, JobTarget, User
from typing import Optional

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/roadmap", tags=["Roadmap"])


@router.post("/generate", response_model=LearningPathOut)
def generate_roadmap(resume_id: int, job_id: int, db: Session = Depends(get_db)):

    resume = db.query(Resume).filter(Resume.id == resume_id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    job = db.query(JobTarget).filter(JobTarget.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    resume_skills = resume.extracted_skills.get("skills", [])
    jd_skills     = job.required_skills.get("skills", [])

    if not resume_skills:
        raise HTTPException(status_code=422, detail="Resume has no extracted skills")
    if not jd_skills:
        raise HTTPException(status_code=422, detail="Job has no extracted skills")

    # gap engine — pure python
    try:
        gap_result = compute_gap(resume_skills, jd_skills)
    except Exception as e:
        logger.error(f"Gap engine failed: {e}")
        raise HTTPException(status_code=500, detail="Gap analysis failed")

    # path generator — networkx + groq summary
    try:
        path_result = generate_path(gap_result, job.job_title)
    except Exception as e:
        logger.error(f"Path generator failed: {e}")
        raise HTTPException(status_code=500, detail="Path generation failed")

    try:
        path = LearningPath(
            user_id      = resume.user_id,
            resume_id    = resume_id,
            job_id       = job_id,
            gap_analysis = gap_result,
            roadmap      = {"steps": path_result["steps"], "estimated_weeks": path_result["estimated_weeks"]},
            summary      = path_result["summary"],
        )
        db.add(path)
        db.commit()
        db.refresh(path)
    except SQLAlchemyError as e:
        db.rollback()
        logger.error(f"DB error: {e}")
        raise HTTPException(status_code=500, detail="Failed to save learning path")

    return path

@router.get("/{path_id}", response_model=LearningPathOut)
def get_roadmap(path_id: int, db: Session = Depends(get_db)):
    path = db.query(LearningPath).filter(LearningPath.id == path_id).first()
    if not path:
        raise HTTPException(status_code=404, detail="Learning path not found")
    return path


@router.get("/user/{user_id}", response_model=list[LearningPathOut])
def get_user_roadmaps(user_id: int, db: Session = Depends(get_db)):
    return db.query(LearningPath).filter(LearningPath.user_id == user_id).all()

@router.get("/{path_id}/full")
def get_full_roadmap(path_id: int, company_id: Optional[int] = None, db: Session = Depends(get_db)):
    path = db.query(LearningPath).filter(LearningPath.id == path_id).first()
    if not path:
        raise HTTPException(status_code=404, detail="Learning path not found")

    # if company_id passed, verify the user belongs to that company
    if company_id:
        user = db.query(User).filter(User.id == path.user_id).first()
        if not user or user.company_id != company_id:
            raise HTTPException(status_code=403, detail="This candidate is not your employee")

    user   = db.query(User).filter(User.id == path.user_id).first()
    job    = db.query(JobTarget).filter(JobTarget.id == path.job_id).first()
    resume = db.query(Resume).filter(Resume.id == path.resume_id).first()

    return {
        "id":           path.id,
        "created_at":   path.created_at.isoformat(),
        "summary":      path.summary,
        "gap_analysis": path.gap_analysis,
        "roadmap":      path.roadmap,
        "user": {
            "id":    user.id    if user else None,
            "name":  user.name  if user else "Unknown",
            "email": user.email if user else "",
        },
        "job": {
            "id":               job.id              if job else None,
            "title":            job.job_title        if job else "Unknown",
            "description":      job.job_description  if job else "",
            "required_skills":  job.required_skills  if job else {},
        },
        "resume": {
            "id":               resume.id               if resume else None,
            "extracted_skills": resume.extracted_skills if resume else {},
        },
    }