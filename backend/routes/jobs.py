from fastapi import APIRouter, UploadFile, File, Form, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError
from groq import BadRequestError, APIConnectionError, RateLimitError
from database import get_db
from models import JobTarget, Company
from schemas import JobTargetOut, JobTextInput
from services.parser import extract_text_from_pdf, extract_skills_with_llm
from config import settings
import logging
from models import JobTarget, Company, User, LearningPath

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/job", tags=["Job"])

ALLOWED_CONTENT_TYPES = (
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
)


def _get_company_or_404(db: Session, company_id: int):
    company = db.query(Company).filter(Company.id == company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")
    return company


def _extract_and_validate(text: str, source: str = "job") -> dict:
    try:
        skills = extract_skills_with_llm(text, source=source)
    except RateLimitError:
        raise HTTPException(status_code=429, detail="LLM rate limit reached")
    except APIConnectionError:
        raise HTTPException(status_code=503, detail="Could not reach LLM service")
    except BadRequestError as e:
        logger.error(f"LLM bad request: {e}")
        raise HTTPException(status_code=502, detail="LLM rejected the request")
    except Exception as e:
        logger.error(f"LLM extraction failed: {e}")
        raise HTTPException(status_code=500, detail="Skill extraction failed")

    if "error" in skills:
        raise HTTPException(status_code=422, detail="LLM returned unparseable response")

    return skills


# ── Upload via file ───────────────────────────────────────
@router.post("/upload", response_model=JobTargetOut)
async def upload_job_file(
    company_id:      int        = Form(...),
    job_title:       str        = Form(...),
    job_description: str        = Form(None),
    file:            UploadFile = File(...),
    db:              Session    = Depends(get_db),
):
    _get_company_or_404(db, company_id)

    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(status_code=400, detail="Only PDF or DOCX allowed")

    try:
        content = await file.read()
    except Exception:
        raise HTTPException(status_code=500, detail="Failed to read file")

    if len(content) == 0:
        raise HTTPException(status_code=400, detail="File is empty")
    if len(content) > settings.MAX_FILE_SIZE_MB * 1024 * 1024:
        raise HTTPException(status_code=413, detail=f"File exceeds {settings.MAX_FILE_SIZE_MB}MB")

    try:
        raw_text = extract_text_from_pdf(content)
    except Exception as e:
        logger.error(f"PDF extraction failed: {e}")
        raise HTTPException(status_code=422, detail="Failed to extract text from file")

    if not raw_text.strip():
        raise HTTPException(status_code=422, detail="No readable text found in file")

    required_skills = _extract_and_validate(raw_text)

    try:
        job = JobTarget(
            company_id      = company_id,
            job_title       = job_title.strip(),
            job_description = job_description,
            raw_text        = raw_text,
            required_skills = required_skills,
        )
        db.add(job)
        db.commit()
        db.refresh(job)
    except SQLAlchemyError as e:
        db.rollback()
        logger.error(f"DB error: {e}")
        raise HTTPException(status_code=500, detail="Database error")

    return job


# ── Upload via text ───────────────────────────────────────
@router.post("/upload-text", response_model=JobTargetOut)
def upload_job_text(payload: JobTextInput, db: Session = Depends(get_db)):
    _get_company_or_404(db, payload.company_id)

    if not payload.job_text.strip():
        raise HTTPException(status_code=400, detail="Job text is empty")
    if len(payload.job_text) < 50:
        raise HTTPException(status_code=400, detail="Job text too short")

    required_skills = _extract_and_validate(payload.job_text)

    try:
        job = JobTarget(
            company_id      = payload.company_id,
            job_title       = payload.job_title.strip(),
            job_description = payload.job_description,
            raw_text        = payload.job_text,
            required_skills = required_skills,
        )
        db.add(job)
        db.commit()
        db.refresh(job)
    except SQLAlchemyError as e:
        db.rollback()
        logger.error(f"DB error: {e}")
        raise HTTPException(status_code=500, detail="Database error")

    return job


# ── Get / List / Delete ───────────────────────────────────
@router.get("/{job_id}", response_model=JobTargetOut)
def get_job(job_id: int, db: Session = Depends(get_db)):
    job = db.query(JobTarget).filter(JobTarget.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job


@router.get("/company/{company_id}", response_model=list[JobTargetOut])
def get_company_jobs(company_id: int, db: Session = Depends(get_db)):
    _get_company_or_404(db, company_id)
    return db.query(JobTarget).filter(JobTarget.company_id == company_id).all()


@router.delete("/{job_id}")
def delete_job(job_id: int, db: Session = Depends(get_db)):
    job = db.query(JobTarget).filter(JobTarget.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    try:
        db.delete(job)
        db.commit()
    except SQLAlchemyError as e:
        db.rollback()
        raise HTTPException(status_code=500, detail="Database error")
    return {"detail": f"Job {job_id} deleted"}

@router.get("/{job_id}/candidates")
def get_job_candidates(job_id: int, db: Session = Depends(get_db)):
    job = db.query(JobTarget).filter(JobTarget.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    paths = db.query(LearningPath).filter(LearningPath.job_id == job_id).all()

    result = []
    for p in paths:
        user = db.query(User).filter(User.id == p.user_id).first()
        result.append({
            "roadmap_id":    p.id,
            "user_id":       p.user_id,
            "user_name":     user.name if user else "Unknown",
            "user_email":    user.email if user else "",
            "coverage_score": p.gap_analysis.get("coverage_score", 0) if p.gap_analysis else 0,
            "missing_count": p.gap_analysis.get("missing_count", 0) if p.gap_analysis else 0,
            "weak_count":    p.gap_analysis.get("weak_count", 0) if p.gap_analysis else 0,
            "estimated_weeks": p.roadmap.get("estimated_weeks", 0) if p.roadmap else 0,
            "summary":       p.summary,
            "created_at":    p.created_at.isoformat(),
        })

    return {"job_id": job_id, "job_title": job.job_title, "candidates": result}