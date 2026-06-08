import networkx as nx
from groq import Groq
from config import settings
import logging

logger = logging.getLogger(__name__)
client = Groq(api_key=settings.GROQ_API_KEY)

# ── Skill Dependency Graph ────────────────────────────────
# edge A → B means "learn A before B"
SKILL_DEPENDENCIES = {
    "python":             ["fastapi", "django", "flask", "machine learning", "data science", "scikit-learn", "tensorflow", "pytorch"],
    "javascript":         ["react.js", "node.js", "typescript", "vue.js", "next.js"],
    "typescript":         ["react.js", "node.js", "next.js"],
    "sql":                ["postgresql", "mysql"],
    "linux":              ["docker", "bash scripting"],
    "docker":             ["kubernetes", "ci/cd pipelines"],
    "machine learning":   ["deep learning", "natural language processing", "computer vision"],
    "data structures and algorithms": ["system design"],
    "rest api":           ["graphql"],
    "postgresql":         ["database optimization"],
    "react.js":           ["next.js"],
    "node.js":            ["express.js"],
    "python":             ["ci/cd pipelines"],
    "aws":                ["terraform"],
    "networking":         ["aws", "google cloud platform", "microsoft azure"],
}


def _build_graph() -> nx.DiGraph:
    G = nx.DiGraph()
    for prereq, dependents in SKILL_DEPENDENCIES.items():
        for dep in dependents:
            G.add_edge(prereq, dep)
    return G


def _order_by_dependencies(gaps: list[dict]) -> list[dict]:
    G = _build_graph()
    gap_names = {g["name"] for g in gaps}

    # only add edges where BOTH nodes are in our gap list
    subgraph = nx.DiGraph()
    for name in gap_names:
        subgraph.add_node(name)

    for u, v in G.edges():
        if u in gap_names and v in gap_names:
            subgraph.add_edge(u, v)

    try:
        ordered_names = list(nx.topological_sort(subgraph))
    except nx.NetworkXUnfeasible:
        logger.warning("Cycle detected in skill graph, falling back to gap score order")
        ordered_names = [g["name"] for g in gaps]

    gap_lookup = {g["name"]: g for g in gaps}

    ordered = []
    for name in ordered_names:
        if name in gap_lookup:
            ordered.append(gap_lookup[name])

    seen = {g["name"] for g in ordered}
    for g in gaps:
        if g["name"] not in seen:
            ordered.append(g)

    return ordered

def _get_dependency_reason(skill_name: str, all_gap_names: set) -> str | None:
    G = _build_graph()
    
    # check if skill even exists in graph before querying predecessors
    if skill_name not in G:
        return None
        
    predecessors = list(G.predecessors(skill_name))
    for pred in predecessors:
        if pred in all_gap_names:
            return pred
    return None

def generate_path(gap_result: dict, job_title: str) -> dict:
    """
    Args:
        gap_result : output from compute_gap()
        job_title  : string like "Backend Engineer"

    Returns:
        {
            "steps": [...],   # ordered learning steps with reasons
            "summary": "...", # Groq generated paragraph
            "estimated_weeks": 6
        }
    """
    gaps      = gap_result["gaps"]
    satisfied = gap_result["satisfied"]

    if not gaps:
        return {
            "steps":           [],
            "summary":         "You already meet all the requirements for this role. No additional learning needed.",
            "estimated_weeks": 0,
        }

    # 1. Reorder gaps by dependency graph
    ordered_gaps = _order_by_dependencies(gaps)
    gap_names    = {g["name"] for g in ordered_gaps}

    # 2. Build steps with reasoning
    steps = []
    for i, gap in enumerate(ordered_gaps):
        prereq = _get_dependency_reason(gap["name"], gap_names)

        if gap["status"] == "MISSING":
            action = f"Learn {gap['name']} from scratch up to {gap['required_level']} level"
        else:
            action = f"Upgrade {gap['name']} from {gap['current_level']} to {gap['required_level']} level"

        reason = (
            f"Prerequisite for other required skills ({prereq} unlocks this)"
            if prereq
            else f"Gap score {gap['gap_score']} — {'critical' if gap['gap_score'] >= 1.5 else 'moderate' if gap['gap_score'] >= 0.8 else 'low'} priority"
        )

        # estimate weeks based on level distance
        weeks = gap["level_distance"] * 2   # 2 weeks per level

        steps.append({
            "order":          i + 1,
            "skill":          gap["name"],
            "status":         gap["status"],
            "current_level":  gap["current_level"],
            "target_level":   gap["required_level"],
            "gap_score":      gap["gap_score"],
            "action":         action,
            "reason":         reason,
            "estimated_weeks": weeks,
        })

    total_weeks = sum(s["estimated_weeks"] for s in steps)

    # 3. Generate summary with Groq
    satisfied_names = [s["name"] for s in satisfied]
    gap_summary_text = "\n".join(
        f"- {s['skill']} ({s['status']}, gap_score: {s['gap_score']})"
        for s in steps
    )

    try:
        response = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[
                {
                    "role": "system",
                    "content": "You are a career coach. Write a concise 3-4 sentence personalized learning roadmap summary. Be specific, encouraging, and practical. No bullet points, just a paragraph."
                },
                {
                    "role": "user",
                    "content": f"""Job Title: {job_title}
Coverage Score: {gap_result['coverage_score'] * 100:.0f}% ready
Satisfied Skills: {', '.join(satisfied_names) if satisfied_names else 'None'}
Skills to Learn:
{gap_summary_text}
Estimated Total Time: {total_weeks} weeks

Write the summary."""
                }
            ],
            temperature=0.7,
        )
        summary = response.choices[0].message.content.strip()
    except Exception as e:
        logger.error(f"Summary generation failed: {e}")
        summary = f"You are {gap_result['coverage_score'] * 100:.0f}% ready for the {job_title} role. Focus on {steps[0]['skill']} first as it is the highest priority gap."

    return {
        "steps":           steps,
        "summary":         summary,
        "estimated_weeks": total_weeks,
    }