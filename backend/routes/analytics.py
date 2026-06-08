from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import Company, User, JobTarget, LearningPath, Resume
from schemas import CompanyAnalytics
from collections import Counter
import logging

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/company/{company_id}", response_model=CompanyAnalytics)
def get_company_analytics(company_id: int, db: Session = Depends(get_db)):
    company = db.query(Company).filter(Company.id == company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")

    # employees under this company
    employees    = db.query(User).filter(User.company_id == company_id).all()
    employee_ids = [e.id for e in employees]

    # jobs posted by company
    jobs     = db.query(JobTarget).filter(JobTarget.company_id == company_id).all()
    job_ids  = [j.id for j in jobs]

    # all roadmaps for this company's jobs
    roadmaps = db.query(LearningPath).filter(LearningPath.job_id.in_(job_ids)).all() if job_ids else []

    # coverage scores
    coverages = [r.gap_analysis.get("coverage_score", 0) for r in roadmaps if r.gap_analysis]
    avg_cov   = round(sum(coverages) / len(coverages), 4) if coverages else 0.0

    # readiness buckets
    buckets = {"0-30": 0, "30-60": 0, "60-100": 0}
    for c in coverages:
        pct = c * 100
        if pct < 30:   buckets["0-30"]   += 1
        elif pct < 60: buckets["30-60"]  += 1
        else:          buckets["60-100"] += 1

    # top skill gaps across all roadmaps
    gap_counter  = Counter()
    sat_counter  = Counter()
    for r in roadmaps:
        if not r.gap_analysis: continue
        for g in r.gap_analysis.get("gaps", []):
            gap_counter[g["name"]] += 1
        for s in r.gap_analysis.get("satisfied", []):
            sat_counter[s["name"]] += 1

    top_gaps = [{"name": k, "count": v} for k, v in gap_counter.most_common(10)]
    top_sat  = [{"name": k, "count": v} for k, v in sat_counter.most_common(10)]

    return {
        "total_employees":   len(employees),
        "total_jobs":        len(jobs),
        "total_roadmaps":    len(roadmaps),
        "avg_coverage":      avg_cov,
        "top_skill_gaps":    top_gaps,
        "top_satisfied":     top_sat,
        "readiness_buckets": buckets,
    }