from fastapi import APIRouter, UploadFile, File, Form, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError
from groq import BadRequestError, APIConnectionError, RateLimitError
from database import get_db
from models import Resume, User
from schemas import ResumeOut
from services.parser import extract_text_from_pdf, extract_skills_with_llm
from config import settings
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/resume", tags=["Resume"])

ALLOWED_CONTENT_TYPES = (
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
)

def _get_or_404(db: Session, user_id: int) -> User:
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail=f"User {user_id} not found")
    return user


@router.post("/upload", response_model=ResumeOut)
async def upload_resume(
    user_id: int = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    # 1. Validate user exists
    _get_or_404(db, user_id)

    # 2. Validate file type
    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(status_code=400, detail="Only PDF or DOCX allowed")

    # 3. Read & validate file size
    try:
        content = await file.read()
    except Exception:
        raise HTTPException(status_code=500, detail="Failed to read uploaded file")

    max_bytes = settings.MAX_FILE_SIZE_MB * 1024 * 1024
    if len(content) > max_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds {settings.MAX_FILE_SIZE_MB} MB limit"
        )
    if len(content) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")

    # 4. Extract raw text
    try:
        raw_text = extract_text_from_pdf(content)
    except Exception as e:
        logger.error(f"PDF extraction failed: {e}")
        raise HTTPException(status_code=422, detail="Failed to extract text from file")

    if not raw_text.strip():
        raise HTTPException(status_code=422, detail="No readable text found in file")

    # 5. LLM skill extraction
    try:
        extracted_skills = extract_skills_with_llm(raw_text, source="resume")
    except RateLimitError:
        raise HTTPException(status_code=429, detail="LLM rate limit reached, try again later")
    except APIConnectionError:
        raise HTTPException(status_code=503, detail="Could not reach LLM service")
    except BadRequestError as e:
        logger.error(f"LLM bad request: {e}")
        raise HTTPException(status_code=502, detail="LLM rejected the request")
    except Exception as e:
        logger.error(f"LLM extraction failed: {e}")
        raise HTTPException(status_code=500, detail="Skill extraction failed")

    if "error" in extracted_skills:
        logger.warning(f"LLM parse issue: {extracted_skills.get('raw')}")
        raise HTTPException(status_code=422, detail="LLM returned unparseable response")

    # 6. Persist to DB
    try:
        resume = Resume(
            user_id=user_id,
            raw_text=raw_text,
            extracted_skills=extracted_skills,
        )
        db.add(resume)
        db.commit()
        db.refresh(resume)
    except SQLAlchemyError as e:
        db.rollback()
        logger.error(f"DB error: {e}")
        raise HTTPException(status_code=500, detail="Database error while saving resume")

    return resume


@router.get("/{resume_id}", response_model=ResumeOut)
def get_resume(resume_id: int, db: Session = Depends(get_db)):
    try:
        resume = db.query(Resume).filter(Resume.id == resume_id).first()
    except SQLAlchemyError as e:
        logger.error(f"DB error: {e}")
        raise HTTPException(status_code=500, detail="Database error")

    if not resume:
        raise HTTPException(status_code=404, detail=f"Resume {resume_id} not found")
    return resume


@router.get("/user/{user_id}", response_model=list[ResumeOut])
def get_user_resumes(user_id: int, db: Session = Depends(get_db)):
    _get_or_404(db, user_id)
    try:
        return db.query(Resume).filter(Resume.user_id == user_id).all()
    except SQLAlchemyError as e:
        logger.error(f"DB error: {e}")
        raise HTTPException(status_code=500, detail="Database error")


@router.post("/test-extract")
async def test_extract(file: UploadFile = File(...)):
    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(status_code=400, detail="Only PDF or DOCX allowed")
    try:
        content = await file.read()
        raw_text = extract_text_from_pdf(content)
    except Exception as e:
        logger.error(f"Test extract failed: {e}")
        raise HTTPException(status_code=422, detail="Failed to extract text")
    return {"extracted_text": raw_text}