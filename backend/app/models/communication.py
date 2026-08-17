import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, ForeignKey, Integer, JSON, Boolean, Text
from app.db.base import Base

def generate_uuid():
    return str(uuid.uuid4())

class AIConversation(Base):
    __tablename__ = "ai_conversations"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    role_at_time = Column(String(50), nullable=False)
    title = Column(String(255), default="AI Conversation")
    scope_snapshot_json = Column(JSON, default=dict)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc), nullable=False)
    archived_at = Column(DateTime, nullable=True)


class AIChatMessage(Base):
    __tablename__ = "ai_chat_messages"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    conversation_id = Column(String(36), ForeignKey("ai_conversations.id", ondelete="CASCADE"), nullable=False, index=True)
    sender = Column(String(50), nullable=False)  # USER, ASSISTANT, SYSTEM
    content = Column(Text, nullable=False)
    audio_storage_path = Column(String(500), nullable=True)
    tool_calls_json = Column(JSON, nullable=True)
    retrieved_sources_json = Column(JSON, nullable=True)
    answer_type = Column(String(50), default="GENERAL_KNOWLEDGE")  # PERSONALIZED, GENERAL_KNOWLEDGE, MIXED
    tokens_used = Column(Integer, default=0)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    category = Column(String(50), default="SYSTEM")  # APPOINTMENT, FOLLOW_UP, MEDICATION, MRI_REMINDER, COGNITIVE_REMINDER, RISK_ALERT, SYSTEM
    title = Column(String(255), nullable=False)
    body = Column(Text, nullable=False)
    is_read = Column(Boolean, default=False)
    priority = Column(String(50), default="NORMAL")  # NORMAL, HIGH, CRITICAL
    related_entity_type = Column(String(50), nullable=True)
    related_entity_id = Column(String(36), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    read_at = Column(DateTime, nullable=True)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=True, index=True)
    event_type = Column(String(100), nullable=False)
    resource_type = Column(String(100), nullable=True)
    resource_id = Column(String(36), nullable=True)
    ip_address = Column(String(50), nullable=True)
    user_agent = Column(String(255), nullable=True)
    metadata_json = Column(JSON, default=dict)
    occurred_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)


class RiskAlert(Base):
    __tablename__ = "risk_alerts"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    patient_id = Column(String(36), ForeignKey("patient_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    risk_assessment_id = Column(String(36), ForeignKey("risk_assessments.id"), nullable=False)
    alert_level = Column(String(50), nullable=False)  # HIGH, CRITICAL
    notified_patient_at = Column(DateTime, nullable=True)
    notified_doctor_at = Column(DateTime, nullable=True)
    doctor_id_notified = Column(String(36), ForeignKey("doctor_profiles.id"), nullable=True)
    acknowledged_at = Column(DateTime, nullable=True)
    follow_up_id = Column(String(36), ForeignKey("follow_ups.id"), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
