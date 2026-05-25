import os
from typing import Any

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from supabase import Client, create_client

load_dotenv()

app = FastAPI()

supabase_url = os.getenv("SUPABASE_URL")
supabase_key = (
    os.getenv("SUPABASE_SERVICE_ROLE_KEY")
    or os.getenv("SUPABASE_KEY")
    or os.getenv("SUPABASE_PUBLISHABLE_KEY")
)

if not supabase_url:
    raise RuntimeError("Missing SUPABASE_URL environment variable.")

if not supabase_key:
    raise RuntimeError(
        "Missing Supabase key. Set SUPABASE_SERVICE_ROLE_KEY, SUPABASE_KEY, or SUPABASE_PUBLISHABLE_KEY in your environment."
    )

supabase: Client = create_client(supabase_url, supabase_key)
SESSIONS_TABLE = "sessions"
CHAT_HISTORY_TABLE = "chat_history"

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class SessionCreateRequest(BaseModel):
    user_id: str


class MessageCreateRequest(BaseModel):
    user_id: str
    text: str


def _response_data(response: Any) -> Any:
    return getattr(response, "data", response)


def _normalize_message(row: dict[str, Any]) -> dict[str, Any]:
    sender = row.get("sender")
    if not sender:
        role = row.get("role")
        if role in {"user", "ai"}:
            sender = role
        else:
            sender = "user" if row.get("user_id") else "ai"

    return {
        "id": row.get("id"),
        "sender": sender,
        "text": row.get("text") or row.get("content") or "",
        "created_at": row.get("created_at"),
        "code": row.get("code"),
    }


def _normalize_session(row: dict[str, Any], messages: list[dict[str, Any]] | None = None) -> dict[str, Any]:
    return {
        "id": row.get("id"),
        "user_id": row.get("user_id"),
        "created_at": row.get("created_at"),
        "messages": messages or [],
    }


def _insert_message(payload: dict[str, Any]) -> dict[str, Any]:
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
            data = _response_data(response)
            if isinstance(data, list) and data:
                return data[0]
            if isinstance(data, dict):
                return data
        except Exception as exc:
            last_error = exc

    raise HTTPException(status_code=500, detail=f"Unable to save message: {last_error}")


def _get_messages_for_session(session_id: str) -> list[dict[str, Any]]:
    try:
        response = (
            supabase.table(CHAT_HISTORY_TABLE)
            .select("*")
            .eq("session_id", session_id)
            .order("created_at")
            .execute()
        )
        data = _response_data(response) or []
        return [_normalize_message(row) for row in data]
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Unable to load session messages: {exc}") from exc


def _get_session_or_404(session_id: str) -> dict[str, Any]:
    try:
        response = supabase.table(SESSIONS_TABLE).select("*").eq("id", session_id).limit(1).execute()
        data = _response_data(response) or []
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Unable to load session: {exc}") from exc

    if not data:
        raise HTTPException(status_code=404, detail="Session not found")

    row = data[0]
    return _normalize_session(row, _get_messages_for_session(session_id))


@app.post("/connect")
def connect_sim():
    return {"status": "Connection endpoint not implemented for macOS"}


@app.get("/sessions")
def list_sessions(user_id: str = Query(...)) -> list[dict[str, Any]]:
    try:
        response = (
            supabase.table(SESSIONS_TABLE)
            .select("*")
            .eq("user_id", user_id)
            .order("created_at", desc=True)
            .execute()
        )
        data = _response_data(response) or []
        return [_normalize_session(row) for row in data]
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Unable to load sessions: {exc}") from exc


@app.post("/sessions")
def create_session(req: SessionCreateRequest) -> dict[str, Any]:
    try:
        response = supabase.table(SESSIONS_TABLE).insert({"user_id": req.user_id}).select("*").execute()
        data = _response_data(response) or []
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

    return _normalize_session(data[0], [])


@app.get("/sessions/{session_id}")
def get_session(session_id: str) -> dict[str, Any]:
    return _get_session_or_404(session_id)


@app.delete("/sessions/{session_id}")
def delete_session(session_id: str) -> dict[str, str]:
    _get_session_or_404(session_id)

    try:
        supabase.table(CHAT_HISTORY_TABLE).delete().eq("session_id", session_id).execute()
        supabase.table(SESSIONS_TABLE).delete().eq("id", session_id).execute()
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Unable to delete session: {exc}") from exc

    return {"status": "deleted"}


@app.post("/sessions/{session_id}/messages")
def create_message(session_id: str, req: MessageCreateRequest) -> dict[str, Any]:
    _get_session_or_404(session_id)

    user_row = _insert_message(
        {
            "session_id": session_id,
            "user_id": req.user_id,
            "sender": "user",
            "text": req.text,
        }
    )

    mock_generated_code = """is
do
    local stn : object;
    stn := root.MaterialFlow.Station.createObject(.Models.Model, 200, 200, "AuthTestStation");
end;"""
    ai_reply = "Groq is disabled. Test code would execute here (COM not supported on macOS)"

    ai_row = _insert_message(
        {
            "session_id": session_id,
            "user_id": req.user_id,
            "sender": "ai",
            "text": ai_reply,
            "code": mock_generated_code,
        }
    )

    return {
        "user_message": _normalize_message(user_row),
        "reply_message": _normalize_message(ai_row),
        "reply": ai_reply,
        "code": mock_generated_code,
        "simulation_data": {"throughput": 850, "utilization": 91.2, "cycleTime": 42, "wip": 17, "energy": 133},
        "session": _get_session_or_404(session_id),
    }


@app.post("/chat")
def process_chat(req: MessageCreateRequest) -> dict[str, Any]:
    temp_session = create_session(SessionCreateRequest(user_id=req.user_id))
    return create_message(temp_session["id"], req)
