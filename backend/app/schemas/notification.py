from typing import Optional
from pydantic import BaseModel

class NotificationResponse(BaseModel):
    id: str
    category: str
    title: str
    body: str
    is_read: bool
    priority: str
    related_entity_type: Optional[str] = None
    related_entity_id: Optional[str] = None
    created_at: str
