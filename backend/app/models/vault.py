import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, ForeignKey, Integer, JSON, Boolean, Text
from app.db.base import Base

def generate_uuid():
    return str(uuid.uuid4())

class MedicalVaultItem(Base):
    __tablename__ = "medical_vault_items"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    patient_id = Column(String(36), ForeignKey("patient_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    category = Column(String(100), nullable=False)  # MRI, CT, XRAY, LAB_REPORT, BLOOD_REPORT, PRESCRIPTION, DOCTOR_REPORT, DISCHARGE_SUMMARY, COGNITIVE_ASSESSMENT, MEDICAL_CERTIFICATE, OTHER
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    document_date = Column(String(50), nullable=True)
    upload_date = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    doctor_name = Column(String(255), nullable=True)
    hospital_name = Column(String(255), nullable=True)
    tags_json = Column(JSON, default=list)
    file_type = Column(String(50), nullable=False)
    file_size_bytes = Column(Integer, nullable=False, default=0)
    storage_path = Column(String(500), nullable=False)
    is_archived = Column(Boolean, default=False)
    deleted_at = Column(DateTime, nullable=True)


class VaultShareGrant(Base):
    __tablename__ = "vault_share_grants"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    vault_item_id = Column(String(36), ForeignKey("medical_vault_items.id", ondelete="CASCADE"), nullable=False, index=True)
    grantee_user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    granted_by_user_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    expires_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    revoked_at = Column(DateTime, nullable=True)


class PatientDocumentChunk(Base):
    __tablename__ = "patient_document_chunks"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    vault_item_id = Column(String(36), ForeignKey("medical_vault_items.id", ondelete="CASCADE"), nullable=False, index=True)
    chunk_index = Column(Integer, nullable=False)
    content = Column(Text, nullable=False)
    embedding_json = Column(JSON, nullable=True)
    token_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
