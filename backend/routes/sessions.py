from fastapi import APIRouter, Depends

from backend.core.auth import get_current_user
from backend.db.sessions import (
    create_session_for_user,
    delete_session_and_messages,
    get_session_for_user_or_404,
    list_sessions_for_user,
    update_session,
)
from backend.schemas.session import SessionBase, SessionUpdateRequest

router = APIRouter(prefix="/sessions", tags=["sessions"])


@router.get("", response_model=list[SessionBase])
def list_sessions(current_user: dict = Depends(get_current_user)) -> list[SessionBase]:
    return list_sessions_for_user(current_user["id"])


@router.post("", response_model=SessionBase)
def create_session(current_user: dict = Depends(get_current_user)) -> SessionBase:
    return create_session_for_user(current_user["id"])


@router.get("/{session_id}", response_model=SessionBase)
def get_session(
    session_id: str,
    current_user: dict = Depends(get_current_user),
) -> SessionBase:
    return get_session_for_user_or_404(session_id, current_user["id"])


@router.delete("/{session_id}")
def delete_session(
    session_id: str,
    current_user: dict = Depends(get_current_user),
) -> dict[str, str]:
    get_session_for_user_or_404(session_id, current_user["id"])
    delete_session_and_messages(session_id)
    return {"status": "deleted"}


@router.patch("/{session_id}", response_model=SessionBase)
def update_session_route(
    session_id: str,
    req: SessionUpdateRequest,
    current_user: dict = Depends(get_current_user),
) -> SessionBase:
    get_session_for_user_or_404(session_id, current_user["id"])
    return update_session(session_id, req.project_name)
