from fastapi import APIRouter, Depends

from backend.agents.mock_agent import run_simulation_agent
from backend.core.auth import get_current_user
from backend.db.messages import insert_chat_message, normalize_message
from backend.db.sessions import create_session_for_user, get_session_for_user_or_404
from backend.schemas.chat import MessageCreateRequest
from backend.schemas.session import ChatResponse

router = APIRouter(tags=["chat"])


@router.post("/sessions/{session_id}/messages", response_model=ChatResponse)
def create_message(
    session_id: str,
    req: MessageCreateRequest,
    current_user: dict = Depends(get_current_user),
) -> ChatResponse:
    # Verify the session exists AND belongs to the authenticated user.
    get_session_for_user_or_404(session_id, current_user["id"])

    user_id = current_user["id"]

    user_row = insert_chat_message(
        {
            "session_id": session_id,
            "user_id": user_id,
            "sender": "user",
            "text": req.text,
        }
    )

    agent_result = run_simulation_agent(req.text, user_id, session_id, agent=req.agent)
    ai_row = insert_chat_message(
        {
            "session_id": session_id,
            "user_id": user_id,
            "sender": "ai",
            "text": agent_result.reply,
            "code": agent_result.simtalk_code,
        }
    )

    updated_session = get_session_for_user_or_404(session_id, user_id)

    return ChatResponse(
        user_message=normalize_message(user_row),
        reply_message=normalize_message(ai_row),
        simtalk_code=agent_result.simtalk_code,
        simulation_data=agent_result.simulation_data,
        session=updated_session,
    )
