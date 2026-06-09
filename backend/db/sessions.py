from typing import Any

from fastapi import HTTPException

from backend.core.config import CHAT_HISTORY_TABLE, SESSIONS_TABLE
from backend.db.client import response_data, supabase
from backend.db.messages import get_messages_for_session
from backend.schemas.session import ChatMessage, SessionBase


def normalize_session(row: dict[str, Any], messages: list[ChatMessage] | None = None) -> SessionBase:
    return SessionBase(
        id=row.get("id"),
        user_id=row.get("user_id"),
        project_name=row.get("project_name", "Enter your project name"),
        created_at=row.get("created_at"),
        messages=messages or [],
    )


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


def get_session_for_user_or_404(session_id: str, user_id: str) -> SessionBase:
    """Fetch a session, raising 404 if missing or 403 if it does not belong to the user."""
    session = get_session_or_404(session_id)
    if session.user_id != user_id:
        raise HTTPException(status_code=403, detail="Access denied.")
    return session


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


def update_session(session_id: str, project_name: str) -> SessionBase:
    # Ensure session exists
    session = get_session_or_404(session_id)
    
    try:
        response = supabase.table(SESSIONS_TABLE).update({"project_name": project_name}).eq("id", session_id).select("*").execute()
        data = response_data(response) or []
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Unable to update session: {exc}") from exc

    if not data:
        raise HTTPException(status_code=500, detail="Session update returned no data.")

    return normalize_session(data[0], session.messages)
