import os

from dotenv import load_dotenv

load_dotenv()


SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = (
    os.getenv("SUPABASE_SERVICE_ROLE_KEY")
    or os.getenv("SUPABASE_KEY")
    or os.getenv("SUPABASE_PUBLISHABLE_KEY")
)

SESSIONS_TABLE = "sessions"
CHAT_HISTORY_TABLE = "chat_history"


def validate_settings() -> None:
    if not SUPABASE_URL:
        raise RuntimeError("Missing SUPABASE_URL environment variable.")

    if not SUPABASE_KEY:
        raise RuntimeError(
            "Missing Supabase key. Set SUPABASE_SERVICE_ROLE_KEY for the backend, or fall back to SUPABASE_PUBLISHABLE_KEY only for limited local development."
        )
