from crewai import Agent, Task, Crew, Process
from crewai.llm import LLM
from config import settings
from services.course_finder import search_youtube_courses
import json
import logging
import time
logger = logging.getLogger(__name__)

# use Groq as LLM backend for CrewAI
llm = LLM(
    model     = "groq/llama-3.1-8b-instant",
    api_key   = settings.GROQ_API_KEY,
    max_tokens = 400,   # limit per call
)


def run_learning_agents(gap_result: dict, job_title: str, user_name: str) -> dict:
    """
    Run 4-agent CrewAI pipeline to generate a comprehensive learning plan.
    Returns structured output with plans, courses, schedule, and coaching.
    """

    gaps      = gap_result.get("gaps", [])
    satisfied = gap_result.get("satisfied", [])
    coverage  = round(gap_result.get("coverage_score", 0) * 100)

    if not gaps:
        return {
            "skill_plan":   [],
            "courses":      {},
            "schedule":     [],
            "coaching":     "You already meet all requirements for this role!",
            "quick_wins":   [],
            "long_term":    [],
        }

    # ── Pre-fetch courses for each gap skill ──────────────────
    course_map = {}
    for gap in gaps[:8]:   # limit to top 8 gaps
        skill   = gap["name"]
        courses = search_youtube_courses(skill, max_results=2)
        course_map[skill] = courses

    # ── Context string for agents ─────────────────────────────
    gap_text = "\n".join(
        f"- {g['name']}: {g['status']} (gap_score: {g['gap_score']}, target: {g['required_level']})"
        for g in gaps[:10]
    )
    sat_text = ", ".join(s["name"] for s in satisfied[:8]) or "None"
    course_text = "\n".join(
        f"- {skill}: {courses[0]['title'] if courses else 'No course found'} ({courses[0]['url'] if courses else ''})"
        for skill, courses in course_map.items()
    )

    # ── Agent 1: Skill Analyst ────────────────────────────────
    skill_analyst = Agent(
        role  = "Senior Skill Gap Analyst",
        goal  = "Analyze skill gaps and create a prioritized learning plan",
        backstory = "You are an expert career analyst who specializes in identifying the most efficient learning path for professionals. You understand skill dependencies and know which skills unlock the most opportunities.",
        llm   = llm,
        verbose = False,
    )

    # ── Agent 2: Course Scout ─────────────────────────────────
    course_scout = Agent(
        role  = "Learning Resource Specialist",
        goal  = "Map the best learning resources to each skill gap",
        backstory = "You are a learning specialist who knows which resources are most effective for different skill levels. You always recommend practical, hands-on learning over theory.",
        llm   = llm,
        verbose = False,
    )

    # ── Agent 3: Schedule Builder ─────────────────────────────
    schedule_builder = Agent(
        role  = "Learning Schedule Architect",
        goal  = "Build a realistic week-by-week learning schedule",
        backstory = "You are an expert at building sustainable learning schedules. You understand that people have limited time and need a balance of learning and practice. You build schedules that are ambitious but achievable.",
        llm   = llm,
        verbose = False,
    )

    # ── Agent 4: Career Coach ─────────────────────────────────
    career_coach = Agent(
        role  = "Senior Career Coach",
        goal  = "Provide personalized career coaching and motivation",
        backstory = "You are an experienced career coach who has helped hundreds of professionals land their dream jobs. You give honest, practical advice that focuses on quick wins and long-term growth.",
        llm   = llm,
        verbose = False,
    )

    # ── Tasks ─────────────────────────────────────────────────
    task1 = Task(
        description = f"""
Analyze the skill gaps for {user_name} who is targeting the role of {job_title}.
Current readiness: {coverage}%

Skill gaps:
{gap_text}

Already strong in: {sat_text}

Create a prioritized learning plan. Identify:
1. Top 5 most critical skills to learn first (with reasons)
2. Which skills are quick wins (can be learned in 1-2 weeks)
3. Which skills are long-term investments (3+ weeks)
4. Skills that unlock other skills (prerequisites)

Return as a structured list.
""",
        expected_output = "A prioritized list of skills with reasoning, quick wins, and long-term goals",
        agent           = skill_analyst,
    )

    task2 = Task(
        description = f"""
Based on the skill analysis, map learning resources to each skill.
Available courses found:
{course_text}

For each of the top 5 priority skills:
1. Recommend the best course from the available list
2. Suggest a practical project to build after learning
3. Estimate realistic hours needed

Keep recommendations practical and beginner-friendly where needed.
""",
        expected_output = "A mapping of skills to courses and projects with time estimates",
        agent           = course_scout,
        context         = [task1],
    )

    task3 = Task(
        description = f"""
Build a week-by-week learning schedule for {user_name}.
Assume 10-15 hours per week available for learning.

Create a 6-8 week schedule that:
1. Starts with foundational/prerequisite skills
2. Balances learning theory and hands-on practice
3. Includes milestone checkpoints
4. Ends with a capstone project idea

Format as: Week 1: [skill] - [activity] - [hours]
""",
        expected_output = "A detailed week-by-week schedule with activities and hours",
        agent           = schedule_builder,
        context         = [task1, task2],
    )

    task4 = Task(
        description = f"""
Write personalized career coaching advice for {user_name} targeting {job_title}.
Current readiness: {coverage}%

Based on the analysis:
1. Write an encouraging but honest assessment (2-3 sentences)
2. List 3 quick wins they can achieve in the next 2 weeks
3. Give 2 long-term career tips specific to {job_title}
4. End with a motivating closing statement

Be specific, practical, and encouraging. No generic advice.
""",
        expected_output = "Personalized coaching advice with quick wins and long-term tips",
        agent           = career_coach,
        context         = [task1, task2, task3],
    )

    # ── Run Crew ──────────────────────────────────────────────
    try:
        crew = Crew(
            agents  = [skill_analyst, course_scout, schedule_builder, career_coach],
            tasks   = [task1, task2, task3, task4],
            process = Process.sequential,
            verbose = False,
        )
        result = crew.kickoff()

        # parse task outputs
        outputs = [t.output.raw if hasattr(t.output, 'raw') else str(t.output) for t in crew.tasks]

        return {
            "skill_plan":  outputs[0] if len(outputs) > 0 else "",
            "courses":     course_map,
            "schedule":    outputs[2] if len(outputs) > 2 else "",
            "coaching":    outputs[3] if len(outputs) > 3 else "",
            "quick_wins":  [],
            "long_term":   [],
            "raw_result":  str(result),
        }

    except Exception as e:
        logger.error(f"CrewAI failed: {e}")
        # graceful fallback
        return {
            "skill_plan":  f"Focus on: {', '.join(g['name'] for g in gaps[:5])}",
            "courses":     course_map,
            "schedule":    "Week 1-2: Foundation skills\nWeek 3-4: Core skills\nWeek 5-6: Advanced topics",
            "coaching":    f"You're {coverage}% ready for {job_title}. Keep going!",
            "quick_wins":  [g["name"] for g in gaps if g.get("level_distance", 3) == 1][:3],
            "long_term":   [g["name"] for g in gaps if g.get("level_distance", 0) >= 2][:3],
            "error":       str(e),
        }