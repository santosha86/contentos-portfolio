"""
Configuration management for SM Automation.
Loads settings from environment variables.
"""

import os
from pathlib import Path
from dotenv import load_dotenv

# Determine project root
_project_root = Path(os.getenv("PROJECT_ROOT", Path(__file__).parent.parent))

# Load .env file from project root
load_dotenv(_project_root / ".env")


class Config:
    """Application configuration."""

    # Base directory (set by streamlit app or use current dir)
    BASE_DIR = _project_root

    # Google Sheets
    _creds_file = os.getenv("GOOGLE_CREDENTIALS_FILE", "credentials.json")
    GOOGLE_CREDENTIALS_FILE = str(BASE_DIR / _creds_file) if not os.path.isabs(_creds_file) else _creds_file
    GOOGLE_SHEET_ID = os.getenv("GOOGLE_SHEET_ID", "")

    # Claude API
    CLAUDE_API_KEY = os.getenv("CLAUDE_API_KEY", "")
    CLAUDE_MODEL = os.getenv("CLAUDE_MODEL", "claude-sonnet-4-20250514")

    # Telegram
    TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN", "")
    TELEGRAM_CHAT_ID = os.getenv("TELEGRAM_CHAT_ID", "")

    # Typefully
    TYPEFULLY_API_KEY = os.getenv("TYPEFULLY_API_KEY", "")

    # App Settings
    LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO")
    TIMEZONE = os.getenv("TIMEZONE", "Asia/Kolkata")

    # Paths
    LOGS_DIR = BASE_DIR / "logs"

    # Sheet Names
    SHEET_CONTENT_CALENDAR = "Content_Calendar"
    SHEET_CONFIG_PILLARS = "Config_Pillars"
    SHEET_CONFIG_SCHEDULE = "Config_Schedule"
    SHEET_CONFIG_VOICE = "Config_Voice"
    SHEET_CONFIG_ANGLES = "Config_Angles"
    SHEET_CONFIG_CTAS = "Config_CTAs"

    # Content Pillars (hardcoded fallback)
    DEFAULT_PILLARS = {
        "P1": {
            "name": "AI/ML Architecture",
            "description": "System design patterns for ML systems at scale",
            "example_topics": "Model serving, Feature stores, ML pipelines",
            "hashtags": "#AI #MLOps #Architecture"
        },
        "P2": {
            "name": "LLM Engineering",
            "description": "Practical LLM implementation and optimization",
            "example_topics": "Prompt engineering, RAG, Fine-tuning",
            "hashtags": "#LLM #GPT #GenAI"
        },
        "P3": {
            "name": "MLOps & Infrastructure",
            "description": "DevOps practices for ML systems",
            "example_topics": "CI/CD for ML, Model monitoring, A/B testing",
            "hashtags": "#MLOps #DevOps #DataOps"
        },
        "P4": {
            "name": "AI Strategy",
            "description": "Business and technical strategy for AI adoption",
            "example_topics": "Build vs buy, Team structure, ROI",
            "hashtags": "#AIStrategy #Leadership #Tech"
        },
        "P5": {
            "name": "Tools & Frameworks",
            "description": "Practical tools and framework reviews",
            "example_topics": "LangChain, Vector DBs, Model hubs",
            "hashtags": "#Tools #Frameworks #OpenSource"
        }
    }

    # Schedule (day -> pillar/angle mapping)
    DEFAULT_SCHEDULE = {
        "MON": {"pillar_id": "P1", "angle_id": "deep_dive"},
        "TUE": {"pillar_id": "P2", "angle_id": "story"},
        "WED": {"pillar_id": "P3", "angle_id": "framework"},
        "THU": {"pillar_id": "P4", "angle_id": "contrarian"},
        "FRI": {"pillar_id": "P5", "angle_id": "quick_tips"},
        "SAT": {"pillar_id": "OFF", "angle_id": "OFF"},
        "SUN": {"pillar_id": "P1", "angle_id": "deep_dive"}
    }

    # Angles
    DEFAULT_ANGLES = {
        "deep_dive": {
            "name": "Deep Dive",
            "guidelines": "Technical deep-dive with specific examples and metrics"
        },
        "story": {
            "name": "Story",
            "guidelines": "Personal experience or case study format"
        },
        "framework": {
            "name": "Framework",
            "guidelines": "Step-by-step framework or methodology"
        },
        "contrarian": {
            "name": "Contrarian",
            "guidelines": "Challenge conventional wisdom with evidence"
        },
        "quick_tips": {
            "name": "Quick Tips",
            "guidelines": "Actionable tips in list format"
        }
    }

    # Voice
    DEFAULT_VOICE = {
        "profile": "Senior AI/ML Engineer with 10+ years experience in enterprise systems",
        "audience": "AI/ML engineers, architects, and technical leaders",
        "style": "Direct, practical, experience-based insights"
    }

    @classmethod
    def validate(cls) -> list[str]:
        """Validate required configuration. Returns list of missing items."""
        missing = []

        if not cls.GOOGLE_SHEET_ID:
            missing.append("GOOGLE_SHEET_ID")
        if not cls.CLAUDE_API_KEY:
            missing.append("CLAUDE_API_KEY")
        if not cls.TELEGRAM_BOT_TOKEN:
            missing.append("TELEGRAM_BOT_TOKEN")
        if not cls.TELEGRAM_CHAT_ID:
            missing.append("TELEGRAM_CHAT_ID")

        return missing


# Create logs directory if it doesn't exist
Config.LOGS_DIR.mkdir(exist_ok=True)
