from fastapi import APIRouter, Query

from db.supabase import (
    create_session_for_user,
    delete_session_and_messages,
    get_session_or_404,
    list_sessions_for_user,
)
from schemas.models import SessionBase, SessionCreateRequest

router = APIRouter(prefix="/sessions", tags=["sessions"])


@router.get("", response_model=list[SessionBase])
def list_sessions(user_id: str = Query(...)) -> list[SessionBase]:
    return list_sessions_for_user(user_id)


@router.post("", response_model=SessionBase)
def create_session(req: SessionCreateRequest) -> SessionBase:
    return create_session_for_user(req.user_id)


@router.get("/{session_id}", response_model=SessionBase)
def get_session(session_id: str) -> SessionBase:
    return get_session_or_404(session_id)


@router.delete("/{session_id}")
def delete_session(session_id: str) -> dict[str, str]:
    delete_session_and_messages(session_id)
    return {"status": "deleted"}
