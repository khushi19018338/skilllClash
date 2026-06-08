from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from database import Base

import uuid

class Invite(Base):
    __tablename__ = "invites"
    id           = Column(Integer, primary_key=True, index=True)
    company_id   = Column(Integer, ForeignKey("companies.id"), nullable=False)
    user_id      = Column(Integer, ForeignKey("users.id"), nullable=False)
    status       = Column(String(20), default="pending")  # pending | accepted | declined
    created_at   = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    responded_at = Column(DateTime, nullable=True)
    company      = relationship("Company")
    user         = relationship("User")

class Resume(Base):
    __tablename__ = "resumes"
    id               = Column(Integer, primary_key=True, index=True)
    user_id          = Column(Integer, ForeignKey("users.id"), nullable=False)
    raw_text         = Column(Text)
    extracted_skills = Column(JSON)
    uploaded_at      = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    user             = relationship("User", back_populates="resumes")
    paths            = relationship("LearningPath", back_populates="resume")


class JobTarget(Base):
    __tablename__ = "job_targets"
    id              = Column(Integer, primary_key=True, index=True)
    company_id      = Column(Integer, ForeignKey("companies.id"), nullable=False)
    job_title       = Column(String(200), nullable=False)
    job_description = Column(Text, nullable=True)
    raw_text        = Column(Text)
    required_skills = Column(JSON)
    created_at      = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    company         = relationship("Company", back_populates="jobs")
    paths           = relationship("LearningPath", back_populates="job")


class LearningPath(Base):
    __tablename__ = "learning_paths"
    id           = Column(Integer, primary_key=True, index=True)
    user_id      = Column(Integer, ForeignKey("users.id"), nullable=False)
    resume_id    = Column(Integer, ForeignKey("resumes.id"), nullable=False)
    job_id       = Column(Integer, ForeignKey("job_targets.id"), nullable=False)
    gap_analysis = Column(JSON)
    roadmap      = Column(JSON)
    summary      = Column(Text, nullable=True)
    created_at   = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    user         = relationship("User", back_populates="paths")
    resume       = relationship("Resume", back_populates="paths")
    job          = relationship("JobTarget", back_populates="paths")

class User(Base):
    __tablename__ = "users"
    id           = Column(Integer, primary_key=True, index=True)
    name         = Column(String(100), nullable=False)
    email        = Column(String(150), unique=True, index=True)
    password     = Column(String(255), nullable=False)
    company_id   = Column(Integer, ForeignKey("companies.id"), nullable=True)
    created_at   = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    company      = relationship("Company", back_populates="users")
    resumes      = relationship("Resume", back_populates="user")
    paths        = relationship("LearningPath", back_populates="user")


class Company(Base):
    __tablename__ = "companies"
    id           = Column(Integer, primary_key=True, index=True)
    name         = Column(String(200), nullable=False)
    industry     = Column(String(100), nullable=True)
    website      = Column(String(200), nullable=True)
    email        = Column(String(150), unique=True, index=True)
    password     = Column(String(255), nullable=False)
    created_at   = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    jobs         = relationship("JobTarget", back_populates="company")
    users        = relationship("User", back_populates="company")