import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, ForeignKey, Integer, JSON
from app.db.base import Base

def generate_uuid():
    return str(uuid.uuid4())

class ClinicalReport(Base):
    __tablename__ = "clinical_reports"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    patient_id = Column(String(36), ForeignKey("patient_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    study_id = Column(String(36), ForeignKey("mri_studies.id"), nullable=True)
    prediction_id = Column(String(36), ForeignKey("predictions.id"), nullable=True)
    author_user_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    status = Column(String(50), default="DRAFT")  # DRAFT, PENDING_REVIEW, FINALIZED
    report_body_json = Column(JSON, nullable=False)
    pdf_storage_path = Column(String(500), nullable=True)
    reviewed_by_user_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    finalized_at = Column(DateTime, nullable=True)
    version_number = Column(Integer, default=1)
    previous_version_id = Column(String(36), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc), nullable=False)
