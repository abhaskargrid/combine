from typing import Any

from fastapi import HTTPException
from supabase import Client, create_client

from core.config import CHAT_HISTORY_TABLE, SESSIONS_TABLE, SUPABASE_KEY, SUPABASE_URL
from schemas.models import ChatMessage, SessionBase

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)


def response_data(response: Any) -> Any:
    return getattr(response, "data", response)


def normalize_message(row: dict[str, Any]) -> ChatMessage:
    sender = row.get("sender")
    if not sender:
        role = row.get("role")
        if role in {"user", "ai"}:
            sender = role
        else:
            sender = "user" if row.get("user_id") else "ai"

    return ChatMessage(
        id=row.get("id"),
        sender=sender,
        text=row.get("text") or row.get("content") or "",
        created_at=row.get("created_at"),
        code=row.get("code"),
    )


def normalize_session(row: dict[str, Any], messages: list[ChatMessage] | None = None) -> SessionBase:
    return SessionBase(
        id=row.get("id"),
        user_id=row.get("user_id"),
        created_at=row.get("created_at"),
        messages=messages or [],
    )


def insert_chat_message(payload: dict[str, Any]) -> dict[str, Any]:
    payload_variants = [
        {
            "session_id": payload["session_id"],
            "user_id": payload.get("user_id"),
            "role": payload.get("sender"),
            "content": payload.get("text"),
            "code": payload.get("code"),
        },
        {
            "session_id": payload["session_id"],
            "user_id": payload.get("user_id"),
            "role": payload.get("sender"),
            "content": payload.get("text"),
        },
    ]

    last_error = None
    for variant in payload_variants:
        clean_variant = {key: value for key, value in variant.items() if value is not None}
        try:
            response = supabase.table(CHAT_HISTORY_TABLE).insert(clean_variant).select("*").execute()
            data = response_data(response)
            if isinstance(data, list) and data:
                return data[0]
            if isinstance(data, dict):
                return data
        except Exception as exc:
            last_error = exc

    raise HTTPException(status_code=500, detail=f"Unable to save message: {last_error}")


def get_messages_for_session(session_id: str) -> list[ChatMessage]:
    try:
        response = (
            supabase.table(CHAT_HISTORY_TABLE)
            .select("*")
            .eq("session_id", session_id)
            .order("created_at")
            .execute()
        )
        data = response_data(response) or []
        return [normalize_message(row) for row in data]
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Unable to load session messages: {exc}") from exc


def get_session_or_404(session_id: str) -> SessionBase:
    try:
        response = supabase.table(SESSIONS_TABLE).select("*").eq("id", session_id).limit(1).execute()
        data = response_data(response) or []
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Unable to load session: {exc}") from exc

    if not data:
        raise HTTPException(status_code=404, detail="Session not found")

    row = data[0]
    return normalize_session(row, get_messages_for_session(session_id))


def list_sessions_for_user(user_id: str) -> list[SessionBase]:
    try:
        response = (
            supabase.table(SESSIONS_TABLE)
            .select("*")
            .eq("user_id", user_id)
            .order("created_at", desc=True)
            .execute()
        )
        data = response_data(response) or []
        return [normalize_session(row) for row in data]
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Unable to load sessions: {exc}") from exc


def create_session_for_user(user_id: str) -> SessionBase:
    try:
        response = supabase.table(SESSIONS_TABLE).insert({"user_id": user_id}).select("*").execute()
        data = response_data(response) or []
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=(
                f"Unable to create session: {exc}. "
                "Create the public.sessions table first and add session_id to public.chat_history."
            ),
        ) from exc

    if not data:
        raise HTTPException(status_code=500, detail="Session creation returned no data.")

    return normalize_session(data[0], [])


def delete_session_and_messages(session_id: str) -> None:
    get_session_or_404(session_id)

    try:
        supabase.table(CHAT_HISTORY_TABLE).delete().eq("session_id", session_id).execute()
        supabase.table(SESSIONS_TABLE).delete().eq("id", session_id).execute()
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Unable to delete session: {exc}") from exc
