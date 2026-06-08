from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime


# ── User ──────────────────────────────────────────────────
class UserCreate(BaseModel):
    name:       str
    email:      EmailStr
    password:   str
    company_id: Optional[int] = None

class UserLogin(BaseModel):
    email:    EmailStr
    password: str

class UserOut(BaseModel):
    id:         int
    name:       str
    email:      str
    company_id: Optional[int]
    created_at: datetime
    model_config = {"from_attributes": True}


# ── Company ──────────────────────────────────────────────────

class CompanyCreate(BaseModel):
    name:     str
    email:    EmailStr
    password: str
    industry: Optional[str] = None
    website:  Optional[str] = None

class CompanyLogin(BaseModel):
    email:    EmailStr
    password: str

class CompanyOut(BaseModel):
    id:         int
    name:       str
    email:      str
    industry:   Optional[str]
    website:    Optional[str]
    created_at: datetime
    model_config = {"from_attributes": True}

# ── Resume ────────────────────────────────────────────────
class ResumeOut(BaseModel):
    id:               int
    user_id:          int
    extracted_skills: dict
    uploaded_at:      datetime
    model_config = {"from_attributes": True}


# ── Job ───────────────────────────────────────────────────
class JobTextInput(BaseModel):
    company_id:      int
    job_title:       str
    job_description: Optional[str] = None
    job_text:        str            # raw JD text for LLM extraction

class JobTargetOut(BaseModel):
    id:              int
    company_id:      int
    job_title:       str
    job_description: Optional[str]
    required_skills: dict
    created_at:      datetime
    model_config = {"from_attributes": True}


# ── Learning Path ─────────────────────────────────────────
class LearningPathOut(BaseModel):
    id:           int
    user_id:      int
    resume_id:    int
    job_id:       int
    gap_analysis: dict
    roadmap:      dict
    summary:      Optional[str] = None
    created_at:   datetime
    model_config = {"from_attributes": True}

# ── Analytics ─────────────────────────────────────────────
class SkillFrequency(BaseModel):
    name:  str
    count: int

class CompanyAnalytics(BaseModel):
    total_employees:   int
    total_jobs:        int
    total_roadmaps:    int
    avg_coverage:      float
    top_skill_gaps:    list[SkillFrequency]
    top_satisfied:     list[SkillFrequency]
    readiness_buckets: dict   # {"0-30": 4, "30-60": 8, "60-100": 12}

# ── Full Roadmap ───────────────────────────────────────────
class FullRoadmapOut(BaseModel):
    id:           int
    user_id:      int
    resume_id:    int
    job_id:       int
    gap_analysis: dict
    roadmap:      dict
    summary:      Optional[str]
    created_at:   datetime
    job_title:    str
    user_name:    str
    user_email:   str
    model_config  = {"from_attributes": True}

# ── Chat ──────────────────────────────────────────────────
class ChatMessage(BaseModel):
    roadmap_id: int
    message:    str
    history:    list[dict] = []   # [{"role": "user/assistant", "content": "..."}]

class ChatResponse(BaseModel):
    reply:   str
    history: list[dict]


class InviteOut(BaseModel):
    id:           int
    company_id:   int
    user_id:      int
    status:       str
    created_at:   datetime
    responded_at: Optional[datetime]
    company_name: Optional[str] = None
    user_name:    Optional[str] = None
    user_email:   Optional[str] = None
    model_config  = {"from_attributes": True}