from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base
from routes import resume, jobs, roadmap, company, users, analytics, chat, invites,courses

# Create all tables on startup
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="SkillForge AI",
    description="Adaptive Career Onboarding Engine",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],   # React dev server
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(invites.router)

app.include_router(company.router)
app.include_router(users.router)
app.include_router(resume.router)
app.include_router(jobs.router)
app.include_router(roadmap.router)
app.include_router(analytics.router)
app.include_router(chat.router)
app.include_router(courses.router)
@app.get("/health")
def health():
    return {"status": "ok"}
