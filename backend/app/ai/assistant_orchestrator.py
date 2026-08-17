from typing import Dict, Any, List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.user import User
from app.ai.scope_resolver import ScopeResolver
from app.ai.prompts.role_prompts import ROLE_SYSTEM_PROMPTS
from app.integrations.llm.gemini_provider import GeminiProvider

class AssistantOrchestrator:
    def __init__(self):
        self.llm = GeminiProvider()

    async def process_user_message(
        self,
        user: User,
        user_message: str,
        chat_history: List[Dict[str, str]],
        db: AsyncSession,
        language: str = "en"
    ) -> Dict[str, Any]:
        # 1. Resolve Access Scope for Requesting User
        scope = await ScopeResolver.resolve(user, db)

        # 2. Select Role-Specific System Prompt
        system_prompt = ROLE_SYSTEM_PROMPTS.get(user.role, ROLE_SYSTEM_PROMPTS["PATIENT"])
        system_prompt += f"\nResponding in language: {language}.\nUser ID Scope: {scope.to_dict()}"

        # 3. Format message history
        messages = chat_history + [{"role": "user", "content": user_message}]

        # 4. Generate Response via Gemini LLM Provider
        response = await self.llm.generate_chat_response(
            messages=messages,
            system_prompt=system_prompt
        )

        answer_type = "PERSONALIZED" if scope.patient_ids else "GENERAL_KNOWLEDGE"

        return {
            "content": response["content"],
            "answer_type": answer_type,
            "retrieved_sources": response.get("citations", []),
            "tool_calls": response.get("tool_calls", [])
        }
