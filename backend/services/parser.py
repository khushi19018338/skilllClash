import pdfplumber
import io
import json
from groq import Groq
from config import settings

client = Groq(api_key=settings.GROQ_API_KEY)

def extract_text_from_pdf(content: bytes) -> str:
    with pdfplumber.open(io.BytesIO(content)) as pdf:
        return "\n".join(page.extract_text() or "" for page in pdf.pages)

def extract_skills_with_llm(raw_text: str, source: str) -> dict:
    
    if source == "resume":
        system_prompt = """You are an expert resume analyzer and skill extraction engine.
Extract skills from the resume considering ALL of the following sections:
- Explicit skills section
- Work experience (tools and technologies used)
- Projects (languages, frameworks, tools built or used)
- Achievements and certifications (inferred competency level)
- Education (relevant technical coursework)

For each skill determine the level based on context clues:
- beginner: mentioned once, coursework only, or "familiar with"
- intermediate: used in internships, small projects, or 1-2 years
- advanced: used in multiple projects, lead roles, or 3+ years

Return ONLY a valid JSON object, no explanation, no markdown, no backticks.
Format: {"skills": [{"name": "skill name", "level": "beginner|intermediate|advanced", "source": "where you found it"}]}

The "source" field should be one of: "skills_section", "experience", "projects", "achievements", "education"
"""
    else:
        system_prompt = """You are a job description analyzer and skill extraction engine.
Extract all required and preferred skills from the job description.
Determine importance weight (0.0 to 1.0) based on:
- 1.0: "must have", "required", "mandatory"
- 0.7: "strong experience in", "proficient"
- 0.5: "nice to have", "preferred", "a plus"
- 0.3: "familiar with", "exposure to"

Return ONLY a valid JSON object, no explanation, no markdown, no backticks.
Format: {"skills": [{"name": "skill name", "level": "beginner|intermediate|advanced", "weight": 0.9}]}
"""

    response = client.chat.completions.create(
        model="llama-3.1-8b-instant",
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user",   "content": f"Source type: {source}\n\nText:\n{raw_text[:3000]}"}
        ],
        temperature=0,
    )

    raw = response.choices[0].message.content.strip()

    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        start = raw.find("{")
        end   = raw.rfind("}") + 1
        try:
            return json.loads(raw[start:end])
        except json.JSONDecodeError:
            return {"skills": [], "error": "parse failed", "raw": raw}