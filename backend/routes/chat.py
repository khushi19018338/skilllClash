from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import LearningPath, JobTarget, User
from schemas import ChatMessage, ChatResponse
from groq import Groq, APIConnectionError, RateLimitError
from config import settings
import logging

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/chat", tags=["Chat"])
client = Groq(api_key=settings.GROQ_API_KEY)


@router.post("/analyze", response_model=ChatResponse)
def chat_about_roadmap(payload: ChatMessage, db: Session = Depends(get_db)):
    path = db.query(LearningPath).filter(LearningPath.id == payload.roadmap_id).first()
    if not path:
        raise HTTPException(status_code=404, detail="Roadmap not found")

    user = db.query(User).filter(User.id == path.user_id).first()
    job  = db.query(JobTarget).filter(JobTarget.id == path.job_id).first()

    # build context for the AI
    gaps      = path.gap_analysis.get("gaps", [])      if path.gap_analysis else []
    satisfied = path.gap_analysis.get("satisfied", []) if path.gap_analysis else []
    steps     = path.roadmap.get("steps", [])          if path.roadmap else []
    coverage  = round((path.gap_analysis.get("coverage_score", 0) if path.gap_analysis else 0) * 100)

    context = f"""You are SkillForge AI, an expert career coach and learning advisor.
You are analyzing the skill profile for {user.name if user else 'a candidate'} 
targeting the role of {job.job_title if job else 'Unknown'}.

Current readiness: {coverage}%
Summary: {path.summary or 'Not available'}

Skill gaps ({len(gaps)} total):
{chr(10).join(f"- {g['name']}: {g['status']} (gap score: {g['gap_score']}, target: {g['required_level']})" for g in gaps[:10])}

Satisfied skills ({len(satisfied)} total):
{chr(10).join(f"- {s['name']}: {s['required_level']}" for s in satisfied[:8])}

Learning roadmap ({len(steps)} steps):
{chr(10).join(f"{s['order']}. {s['skill']} — {s['action']} ({s['estimated_weeks']}w)" for s in steps[:10])}

Answer questions helpfully and specifically about this candidate's profile.
Be concise, practical, and encouraging. No markdown formatting."""

    # build message history
    messages = [{"role": "system", "content": context}]
    for msg in payload.history[-6:]:   # keep last 6 for context window
        messages.append({"role": msg["role"], "content": msg["content"]})
    messages.append({"role": "user", "content": payload.message})

    try:
        response = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=messages,
            temperature=0.7,
            max_tokens=500,
        )
        reply = response.choices[0].message.content.strip()
    except RateLimitError:
        raise HTTPException(status_code=429, detail="Rate limit reached")
    except APIConnectionError:
        raise HTTPException(status_code=503, detail="Could not reach AI service")
    except Exception as e:
        logger.error(f"Chat failed: {e}")
        raise HTTPException(status_code=500, detail="Chat failed")

    updated_history = payload.history + [
        {"role": "user",      "content": payload.message},
        {"role": "assistant", "content": reply},
    ]

    return {"reply": reply, "history": updated_history}