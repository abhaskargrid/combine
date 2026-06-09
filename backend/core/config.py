import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[1] / ".env")


SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")
UPSTASH_REDIS_URL = os.getenv("UPSTASH_REDIS_URL")

SESSIONS_TABLE = "sessions"
CHAT_HISTORY_TABLE = "chat_history"
REDIS_TTL_SECONDS = 6 * 60 * 60  # 6 hours


def validate_settings() -> None:
    if not SUPABASE_URL:
        raise RuntimeError("Missing SUPABASE_URL environment variable.")

    if not SUPABASE_KEY:
        raise RuntimeError("Missing SUPABASE_KEY environment variable.")
        
    if not UPSTASH_REDIS_URL:
        raise RuntimeError("Missing UPSTASH_REDIS_URL environment variable.")
