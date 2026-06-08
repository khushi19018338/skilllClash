from googleapiclient.discovery import build
from config import settings
import logging

logger = logging.getLogger(__name__)

CURATED_FALLBACK = {
    "python":               [{"title": "Python Full Course",           "channel": "freeCodeCamp",    "url": "https://youtube.com/watch?v=rfscVS0vtbw", "duration": "4.5h"}],
    "javascript":           [{"title": "JavaScript Full Course",       "channel": "freeCodeCamp",    "url": "https://youtube.com/watch?v=PkZNo7MFNFg", "duration": "3.5h"}],
    "react.js":             [{"title": "React JS Full Course",         "channel": "Dave Gray",       "url": "https://youtube.com/watch?v=RVFAyFWO4go", "duration": "9h"  }],
    "fastapi":              [{"title": "FastAPI Course",               "channel": "freeCodeCamp",    "url": "https://youtube.com/watch?v=0sOvCWFmrtA", "duration": "2h"  }],
    "docker":               [{"title": "Docker Tutorial for Beginners","channel": "TechWorld",       "url": "https://youtube.com/watch?v=3c-iBn73dDE", "duration": "3h"  }],
    "kubernetes":           [{"title": "Kubernetes Full Course",       "channel": "freeCodeCamp",    "url": "https://youtube.com/watch?v=X48VuDVv0do", "duration": "4h"  }],
    "machine learning":     [{"title": "Machine Learning Course",      "channel": "Andrew Ng",       "url": "https://youtube.com/watch?v=jGwO_UgTS7I", "duration": "10h" }],
    "sql":                  [{"title": "SQL Tutorial Full Course",     "channel": "freeCodeCamp",    "url": "https://youtube.com/watch?v=HXV3zeQKqGY", "duration": "4h"  }],
    "postgresql":           [{"title": "PostgreSQL Tutorial",          "channel": "freeCodeCamp",    "url": "https://youtube.com/watch?v=qw--VYLpxG4", "duration": "4h"  }],
    "aws":                  [{"title": "AWS Certified Cloud Practitioner","channel": "freeCodeCamp", "url": "https://youtube.com/watch?v=SOTamWNgDKc", "duration": "13h" }],
    "system design":        [{"title": "System Design Full Course",    "channel": "Gaurav Sen",      "url": "https://youtube.com/watch?v=xpDnVSmNFX0", "duration": "3h"  }],
    "data structures and algorithms": [{"title": "DSA Full Course",   "channel": "freeCodeCamp",    "url": "https://youtube.com/watch?v=8hly31xKli0", "duration": "8h"  }],
}


def search_youtube_courses(skill: str, max_results: int = 3) -> list[dict]:
    """Search YouTube for courses on a skill."""
    if not settings.YOUTUBE_API_KEY:
        return _get_fallback(skill)

    try:
        youtube = build("youtube", "v3", developerKey=settings.YOUTUBE_API_KEY)
        query   = f"{skill} full course tutorial for beginners"

        request = youtube.search().list(
            part        = "snippet",
            q           = query,
            type        = "video",
            maxResults  = max_results,
            order       = "relevance",
            videoDuration = "long",    # prefer long-form courses
        )
        response = request.execute()

        courses = []
        for item in response.get("items", []):
            snippet = item["snippet"]
            vid_id  = item["id"]["videoId"]
            courses.append({
                "title":     snippet["title"],
                "channel":   snippet["channelTitle"],
                "url":       f"https://youtube.com/watch?v={vid_id}",
                "thumbnail": snippet["thumbnails"]["medium"]["url"],
                "published": snippet["publishedAt"][:10],
                "source":    "youtube",
            })
        return courses if courses else _get_fallback(skill)

    except Exception as e:
        logger.error(f"YouTube search failed for {skill}: {e}")
        return _get_fallback(skill)


def _get_fallback(skill: str) -> list[dict]:
    """Return curated fallback if YouTube API fails."""
    skill_lower = skill.lower()
    for key, courses in CURATED_FALLBACK.items():
        if key in skill_lower or skill_lower in key:
            return [{**c, "source": "curated"} for c in courses]
    return [{
        "title":   f"Search '{skill}' on YouTube",
        "channel": "YouTube",
        "url":     f"https://youtube.com/results?search_query={skill.replace(' ', '+')}+full+course",
        "source":  "search",
    }]