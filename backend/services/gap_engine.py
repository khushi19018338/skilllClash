from typing import Optional

# ── Constants ────────────────────────────────────────────────────────────────

LEVELS = {"beginner": 1, "intermediate": 2, "advanced": 3}

SKILL_ALIASES = {
    "postgres":         "postgresql",
    "js":               "javascript",
    "javascript":       "javascript",
    "typescript":       "typescript",
    "ts":               "typescript",
    "k8s":              "kubernetes",
    "ml":               "machine learning",
    "ai":               "artificial intelligence",
    "node":             "node.js",
    "nodejs":           "node.js",
    "react":            "react.js",
    "reactjs":          "react.js",
    "vue":              "vue.js",
    "vuejs":            "vue.js",
    "mongo":            "mongodb",
    "py":               "python",
    "tf":               "tensorflow",
    "sklearn":          "scikit-learn",
    "scikit":           "scikit-learn",
    "gcp":              "google cloud platform",
    "aws":              "amazon web services",
    "azure":            "microsoft azure",
    "ci/cd":            "ci/cd pipelines",
    "cicd":             "ci/cd pipelines",
    "nlp":              "natural language processing",
    "cv":               "computer vision",
    "oop":              "object oriented programming",
    "rest":             "rest api",
    "restapi":          "rest api",
    "dsa":              "data structures and algorithms",
}


# ── Helpers ──────────────────────────────────────────────────────────────────

def _normalize(skill_name: str) -> str:
    s = skill_name.lower().strip()
    return SKILL_ALIASES.get(s, s)


def _level_to_int(level: str) -> int:
    return LEVELS.get(level.lower().strip(), 1)


def _int_to_level(value: int) -> str:
    return {v: k for k, v in LEVELS.items()}.get(value, "beginner")


# ── Core Engine ───────────────────────────────────────────────────────────────

def compute_gap(resume_skills: list[dict], jd_skills: list[dict]) -> dict:
    """
    Args:
        resume_skills : [{"name": "Python", "level": "intermediate"}, ...]
        jd_skills     : [{"name": "Python", "level": "advanced", "weight": 0.9}, ...]

    Returns:
        {
            "gaps": [...],          # missing or weak skills, sorted by gap_score desc
            "satisfied": [...],     # skills already meeting JD requirements
            "coverage_score": 0.4,  # 0.0 to 1.0, how ready the candidate is
            "total_jd_skills": 7,
            "missing_count": 3,
            "weak_count": 2,
            "satisfied_count": 2,
        }
    """

    # 1. Build normalized resume lookup → {skill_name: level_int}
    resume_lookup: dict[str, int] = {}
    for skill in resume_skills:
        name  = _normalize(skill.get("name", ""))
        level = _level_to_int(skill.get("level", "beginner"))
        if name:
            resume_lookup[name] = level

    gaps      = []
    satisfied = []

    # 2. Iterate over every JD skill and classify
    for skill in jd_skills:
        name     = _normalize(skill.get("name", ""))
        required = _level_to_int(skill.get("level", "beginner"))
        weight   = float(skill.get("weight", 0.5))

        if not name:
            continue

        current_level = resume_lookup.get(name)   # None if missing

        if current_level is None:
            # ── MISSING: candidate has no exposure to this skill
            status         = "MISSING"
            level_distance = required                  # distance from 0 to required
            current        = None

        elif current_level >= required:
            # ── SATISFIED: candidate meets or exceeds requirement
            satisfied.append({
                "name":           name,
                "current_level":  _int_to_level(current_level),
                "required_level": _int_to_level(required),
            })
            continue

        else:
            # ── WEAK: candidate has the skill but needs to level up
            status         = "WEAK"
            level_distance = required - current_level
            current        = _int_to_level(current_level)

        # 3. Gap score formula: weight × level_distance
        gap_score = round(weight * level_distance, 4)

        gaps.append({
            "name":           name,
            "status":         status,
            "current_level":  current,               # None if MISSING
            "required_level": _int_to_level(required),
            "level_distance": level_distance,
            "weight":         weight,
            "gap_score":      gap_score,
        })

    # 4. Sort gaps by gap_score descending — highest priority first
    gaps.sort(key=lambda x: x["gap_score"], reverse=True)

    # 5. Coverage score — how ready is the candidate right now
    total         = len(jd_skills)
    satisfied_cnt = len(satisfied)
    missing_cnt   = sum(1 for g in gaps if g["status"] == "MISSING")
    weak_cnt      = sum(1 for g in gaps if g["status"] == "WEAK")
    coverage      = round(satisfied_cnt / total, 4) if total > 0 else 0.0

    return {
        "gaps":            gaps,
        "satisfied":       satisfied,
        "coverage_score":  coverage,
        "total_jd_skills": total,
        "missing_count":   missing_cnt,
        "weak_count":      weak_cnt,
        "satisfied_count": satisfied_cnt,
    }