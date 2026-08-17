import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, ForeignKey, Integer, JSON, Boolean, Text
from app.db.base import Base

def generate_uuid():
    return str(uuid.uuid4())

class RAGDocument(Base):
    __tablename__ = "rag_documents"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    source_type = Column(String(100), default="CLINICAL_GUIDELINE")  # WHO, ALZHEIMERS_ASSOCIATION, RESEARCH_PAPER, CLINICAL_GUIDELINE, HOSPITAL_PROTOCOL, CASE_STUDY, OTHER
    title = Column(String(255), nullable=False)
    source_url = Column(String(500), nullable=True)
    original_storage_path = Column(String(500), nullable=True)
    ingestion_status = Column(String(50), default="READY")  # PENDING, PARSING, CHUNKING, EMBEDDING, READY, FAILED
    language = Column(String(10), default="en")
    uploaded_by_user_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    is_public_knowledge = Column(Boolean, default=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)


class RAGChunk(Base):
    __tablename__ = "rag_chunks"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    document_id = Column(String(36), ForeignKey("rag_documents.id", ondelete="CASCADE"), nullable=False, index=True)
    chunk_index = Column(Integer, nullable=False)
    content = Column(Text, nullable=False)
    embedding_json = Column(JSON, nullable=True)
    token_count = Column(Integer, default=0)
    metadata_json = Column(JSON, default=dict)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
