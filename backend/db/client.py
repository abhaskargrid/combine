from typing import Any

from supabase import Client, create_client

from backend.core.config import SUPABASE_KEY, SUPABASE_URL

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)


def response_data(response: Any) -> Any:
    return getattr(response, "data", response)
