from typing import Optional, List, Dict, Any
from pydantic import BaseModel

class ConversationCreateRequest(BaseModel):
    title: Optional[str] = "AI Conversation"

class ChatMessageRequest(BaseModel):
    message: str
    language: Optional[str] = "en"
    audio_base64: Optional[str] = None

class ChatMessageResponse(BaseModel):
    id: str
    conversation_id: str
    sender: str
    content: str
    answer_type: str = "GENERAL_KNOWLEDGE"
    retrieved_sources: Optional[List[Dict[str, Any]]] = None
    tool_calls: Optional[List[Dict[str, Any]]] = None
    created_at: str
