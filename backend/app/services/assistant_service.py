import uuid
from typing import List, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.user import User
from app.models.communication import AIConversation, AIChatMessage
from app.ai.assistant_orchestrator import AssistantOrchestrator

class AssistantService:
    def __init__(self):
        self.orchestrator = AssistantOrchestrator()

    async def create_conversation(self, user: User, title: str, db: AsyncSession) -> AIConversation:
        conv = AIConversation(
            id=str(uuid.uuid4()),
            user_id=user.id,
            role_at_time=user.role,
            title=title
        )
        db.add(conv)
        await db.commit()
        await db.refresh(conv)
        return conv

    async def send_message(
        self,
        conversation_id: str,
        user: User,
        user_message: str,
        language: str,
        db: AsyncSession
    ) -> AIChatMessage:
        # Save user message turn
        user_turn = AIChatMessage(
            id=str(uuid.uuid4()),
            conversation_id=conversation_id,
            sender="USER",
            content=user_message
        )
        db.add(user_turn)

        # Get conversation history
        res = await db.execute(
            select(AIChatMessage)
            .where(AIChatMessage.conversation_id == conversation_id)
            .order_by(AIChatMessage.created_at.asc())
        )
        history_rows = res.scalars().all()
        chat_history = [{"role": "user" if m.sender == "USER" else "assistant", "content": m.content} for m in history_rows]

        # Process via Scope-Aware Orchestrator & Gemini Provider
        orch_res = await self.orchestrator.process_user_message(
            user=user,
            user_message=user_message,
            chat_history=chat_history,
            db=db,
            language=language
        )

        assistant_turn = AIChatMessage(
            id=str(uuid.uuid4()),
            conversation_id=conversation_id,
            sender="ASSISTANT",
            content=orch_res["content"],
            answer_type=orch_res.get("answer_type", "GENERAL_KNOWLEDGE"),
            retrieved_sources_json=orch_res.get("retrieved_sources", []),
            tool_calls_json=orch_res.get("tool_calls", [])
        )
        db.add(assistant_turn)
        await db.commit()
        await db.refresh(assistant_turn)
        return assistant_turn
