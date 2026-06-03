from fastapi import APIRouter

from backend.agents.mock_agent import run_simulation_agent
from backend.db.messages import insert_chat_message, normalize_message
from backend.db.sessions import create_session_for_user, get_session_or_404
from backend.schemas.chat import MessageCreateRequest
from backend.schemas.session import ChatResponse

router = APIRouter(tags=["chat"])


@router.post("/sessions/{session_id}/messages", response_model=ChatResponse)
def create_message(session_id: str, req: MessageCreateRequest) -> ChatResponse:
    session = get_session_or_404(session_id)

    user_row = insert_chat_message(
        {
            "session_id": session_id,
            "user_id": req.user_id,
            "sender": "user",
            "text": req.text,
        }
    )

    agent_result = run_simulation_agent(req.text, req.user_id, session_id)
    ai_row = insert_chat_message(
        {
            "session_id": session_id,
            "user_id": req.user_id,
            "sender": "ai",
            "text": agent_result.reply,
            "code": agent_result.simtalk_code,
        }
    )

    return ChatResponse(
        user_message=normalize_message(user_row),
        reply_message=normalize_message(ai_row),
        reply=agent_result.reply,
        code=agent_result.simtalk_code,
        simtalk_code=agent_result.simtalk_code,
        simulation_data=agent_result.simulation_data,
        session=session,
    )


@router.post("/chat", response_model=ChatResponse)
def process_chat(req: MessageCreateRequest) -> ChatResponse:
    temp_session = create_session_for_user(req.user_id)
    return create_message(temp_session.id, req)
