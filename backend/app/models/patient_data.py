import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, ForeignKey, Integer, Float, JSON, Boolean, Text
from app.db.base import Base

def generate_uuid():
    return str(uuid.uuid4())

class MedicalHistory(Base):
    __tablename__ = "medical_history"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    patient_id = Column(String(36), ForeignKey("patient_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    condition_name = Column(String(255), nullable=False)
    diagnosis_date = Column(String(50), nullable=True)
    status = Column(String(50), default="ACTIVE")  # ACTIVE, RESOLVED, CHRONIC
    notes = Column(Text, nullable=True)
    recorded_by_user_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)


class FamilyHistory(Base):
    __tablename__ = "family_history"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    patient_id = Column(String(36), ForeignKey("patient_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    relation = Column(String(50), nullable=False)  # PARENT, SIBLING, GRANDPARENT, OTHER
    condition_name = Column(String(255), nullable=False)
    age_of_onset = Column(Integer, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)


class LifestyleInformation(Base):
    __tablename__ = "lifestyle_information"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    patient_id = Column(String(36), ForeignKey("patient_profiles.id", ondelete="CASCADE"), unique=True, nullable=False)
    smoking_status = Column(String(50), default="Never")
    alcohol_use = Column(String(50), default="None")
    physical_activity_level = Column(String(50), default="Moderate")
    diet_type = Column(String(50), default="Balanced")
    sleep_hours_avg = Column(Float, default=7.0)
    occupation = Column(String(100), nullable=True)
    stress_level = Column(String(50), default="Moderate")
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc), nullable=False)


class Medication(Base):
    __tablename__ = "medications"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    patient_id = Column(String(36), ForeignKey("patient_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    dosage = Column(String(100), nullable=False)
    frequency = Column(String(100), nullable=False)
    prescribing_doctor_id = Column(String(36), ForeignKey("doctor_profiles.id"), nullable=True)
    start_date = Column(String(50), nullable=True)
    end_date = Column(String(50), nullable=True)
    is_active = Column(Boolean, default=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)


class CognitiveAssessment(Base):
    __tablename__ = "cognitive_assessments"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    patient_id = Column(String(36), ForeignKey("patient_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    assessment_type = Column(String(50), nullable=False)  # MMSE, MOCA, CDR, OTHER
    score = Column(Float, nullable=False)
    max_score = Column(Float, nullable=False, default=30.0)
    administered_by_user_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    administered_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    interpretation = Column(Text, nullable=True)
    raw_data_json = Column(JSON, default=dict)


class ClinicalNote(Base):
    __tablename__ = "clinical_notes"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    patient_id = Column(String(36), ForeignKey("patient_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    author_user_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    note_type = Column(String(50), default="CONSULTATION")  # CONSULTATION, FOLLOW_UP, GENERAL, REFERRAL
    content = Column(Text, nullable=False)
    related_appointment_id = Column(String(36), nullable=True)
    is_finalized = Column(Boolean, default=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc), nullable=False)
