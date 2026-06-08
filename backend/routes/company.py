from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError
from database import get_db
from models import Company
from schemas import CompanyCreate, CompanyOut, CompanyLogin
from services.auth_utils import hash_password, verify_password
import logging
from models import Company, User, LearningPath

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/company", tags=["Company"])


@router.post("/register", response_model=CompanyOut)
def register_company(payload: CompanyCreate, db: Session = Depends(get_db)):
    if db.query(Company).filter(Company.email == payload.email).first():
        raise HTTPException(status_code=409, detail="Email already registered")

    if len(payload.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")

    try:
        company = Company(
            name     = payload.name,
            email    = payload.email,
            password = hash_password(payload.password),
            industry = payload.industry,
            website  = payload.website,
        )
        db.add(company)
        db.commit()
        db.refresh(company)
        return company
    except SQLAlchemyError as e:
        db.rollback()
        logger.error(f"DB error: {e}")
        raise HTTPException(status_code=500, detail="Failed to create company")


@router.post("/login", response_model=CompanyOut)
def login_company(payload: CompanyLogin, db: Session = Depends(get_db)):
    company = db.query(Company).filter(Company.email == payload.email).first()
    if not company or not verify_password(payload.password, company.password):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    return company


@router.get("/{company_id}", response_model=CompanyOut)
def get_company(company_id: int, db: Session = Depends(get_db)):
    company = db.query(Company).filter(Company.id == company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")
    return company


@router.get("/", response_model=list[CompanyOut])
def list_companies(db: Session = Depends(get_db)):
    return db.query(Company).all()

@router.get("/{company_id}/employees")
def get_company_employees(company_id: int, db: Session = Depends(get_db)):
    company = db.query(Company).filter(Company.id == company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")

    employees = db.query(User).filter(User.company_id == company_id).all()

    result = []
    for emp in employees:
        roadmaps = db.query(LearningPath).filter(LearningPath.user_id == emp.id).all()
        latest   = roadmaps[-1] if roadmaps else None
        result.append({
            "user_id":        emp.id,
            "name":           emp.name,
            "email":          emp.email,
            "total_roadmaps": len(roadmaps),
            "latest_coverage": latest.gap_analysis.get("coverage_score", 0) if latest and latest.gap_analysis else None,
            "latest_roadmap_id": latest.id if latest else None,
        })

    return {"company_id": company_id, "employees": result}