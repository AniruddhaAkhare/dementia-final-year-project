from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.security.dependencies import get_current_user
from app.models.user import User
from app.schemas.assistant import ConversationCreateRequest, ChatMessageRequest
from app.services.assistant_service import AssistantService

router = APIRouter(prefix="/assistant", tags=["Universal AI Medical Assistant"])
assistant_svc = AssistantService()

@router.post("/conversations", status_code=status.HTTP_201_CREATED)
async def create_conversation(req: ConversationCreateRequest, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    return await assistant_svc.create_conversation(current_user, req.title or "AI Conversation", db)

@router.post("/conversations/{conversation_id}/messages")
async def send_message(conversation_id: str, req: ChatMessageRequest, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    return await assistant_svc.send_message(conversation_id, current_user, req.message, req.language or "en", db)
