from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import LearningPath, JobTarget, User
from services.course_finder import search_youtube_courses
from services.multi_agent import run_learning_agents
import logging

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/courses", tags=["Courses"])


@router.get("/recommend/{roadmap_id}")
def recommend_courses(roadmap_id: int, db: Session = Depends(get_db)):
    path = db.query(LearningPath).filter(LearningPath.id == roadmap_id).first()
    if not path:
        raise HTTPException(status_code=404, detail="Roadmap not found")

    gaps = path.gap_analysis.get("gaps", []) if path.gap_analysis else []
    if not gaps:
        return {"courses": {}, "message": "No gaps to recommend courses for"}

    courses = {}
    for gap in gaps[:8]:
        skill   = gap["name"]
        results = search_youtube_courses(skill, max_results=3)
        courses[skill] = {
            "status":   gap["status"],
            "priority": gap["gap_score"],
            "courses":  results,
        }

    return {
        "roadmap_id": roadmap_id,
        "courses":    courses,
        "total_skills": len(courses),
    }


@router.post("/agent-plan/{roadmap_id}")
def generate_agent_plan(roadmap_id: int, db: Session = Depends(get_db)):
    """Run full multi-agent pipeline for a roadmap."""
    path = db.query(LearningPath).filter(LearningPath.id == roadmap_id).first()
    if not path:
        raise HTTPException(status_code=404, detail="Roadmap not found")

    user = db.query(User).filter(User.id == path.user_id).first()
    job  = db.query(JobTarget).filter(JobTarget.id == path.job_id).first()

    if not path.gap_analysis:
        raise HTTPException(status_code=422, detail="No gap analysis found")

    try:
        result = run_learning_agents(
            gap_result = path.gap_analysis,
            job_title  = job.job_title if job else "Unknown Role",
            user_name  = user.name     if user else "Candidate",
        )
        return {
            "roadmap_id": roadmap_id,
            "agent_plan": result,
        }
    except Exception as e:
        logger.error(f"Agent plan failed: {e}")
        raise HTTPException(status_code=500, detail="Agent pipeline failed")