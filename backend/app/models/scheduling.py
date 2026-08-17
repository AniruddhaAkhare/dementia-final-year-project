import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, ForeignKey, Integer, Float, JSON, Boolean, Text
from app.db.base import Base

def generate_uuid():
    return str(uuid.uuid4())

class Hospital(Base):
    __tablename__ = "hospitals"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(255), nullable=False)
    type = Column(String(50), default="HOSPITAL")  # HOSPITAL, CLINIC, DIAGNOSTIC_CENTER
    address = Column(String(500), nullable=False)
    city = Column(String(100), nullable=True)
    state = Column(String(100), nullable=True)
    country = Column(String(100), nullable=True)
    postal_code = Column(String(20), nullable=True)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    phone = Column(String(50), nullable=True)
    website = Column(String(255), nullable=True)
    specialties_json = Column(JSON, default=list)
    source = Column(String(50), default="MANUAL_VERIFIED")  # EXTERNAL_PLACES_API, MANUAL_VERIFIED
    external_place_id = Column(String(255), nullable=True)
    rating = Column(Float, default=4.5)
    last_synced_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)


class DoctorAvailability(Base):
    __tablename__ = "doctor_availability"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    doctor_id = Column(String(36), ForeignKey("doctor_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    day_of_week = Column(String(20), nullable=True)  # Monday, Tuesday...
    specific_date = Column(String(20), nullable=True)
    start_time = Column(String(20), nullable=False, default="09:00")
    end_time = Column(String(20), nullable=False, default="17:00")
    slot_duration_minutes = Column(Integer, default=30)
    is_recurring = Column(Boolean, default=True)
    is_active = Column(Boolean, default=True)


class Appointment(Base):
    __tablename__ = "appointments"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    patient_id = Column(String(36), ForeignKey("patient_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    doctor_id = Column(String(36), ForeignKey("doctor_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    slot_start = Column(DateTime, nullable=False)
    slot_end = Column(DateTime, nullable=False)
    status = Column(String(50), default="CONFIRMED")  # REQUESTED, CONFIRMED, CANCELLED, RESCHEDULED, COMPLETED, NO_SHOW
    reason = Column(Text, nullable=True)
    related_study_id = Column(String(36), ForeignKey("mri_studies.id"), nullable=True)
    related_report_id = Column(String(36), ForeignKey("clinical_reports.id"), nullable=True)
    cancelled_by_user_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    cancellation_reason = Column(Text, nullable=True)
    created_via = Column(String(50), default="PATIENT_SELF_BOOK")  # PATIENT_SELF_BOOK, DOCTOR_SCHEDULED, SYSTEM_FOLLOW_UP
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)


class FollowUp(Base):
    __tablename__ = "follow_ups"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    patient_id = Column(String(36), ForeignKey("patient_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    doctor_id = Column(String(36), ForeignKey("doctor_profiles.id"), nullable=True)
    follow_up_type = Column(String(50), default="APPOINTMENT")  # APPOINTMENT, MEDICATION, MRI_RESCAN, COGNITIVE_ASSESSMENT
    recommended_date = Column(String(50), nullable=False)
    interval_description = Column(String(255), nullable=True)
    status = Column(String(50), default="PENDING")  # PENDING, SCHEDULED, COMPLETED, MISSED, CANCELLED
    related_prediction_id = Column(String(36), ForeignKey("predictions.id"), nullable=True)
    source = Column(String(50), default="DOCTOR_MANUAL")  # RISK_ENGINE, DOCTOR_MANUAL
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)


class Reminder(Base):
    __tablename__ = "reminders"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    patient_id = Column(String(36), ForeignKey("patient_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    reminder_type = Column(String(50), nullable=False)  # APPOINTMENT, MEDICATION, MRI, COGNITIVE_ASSESSMENT, FOLLOW_UP
    related_entity_type = Column(String(50), nullable=True)
    related_entity_id = Column(String(36), nullable=True)
    title = Column(String(255), nullable=False)
    remind_at = Column(DateTime, nullable=False)
    status = Column(String(50), default="PENDING")  # PENDING, SENT, ACKNOWLEDGED, CANCELLED
    channel = Column(String(50), default="PUSH")  # PUSH, EMAIL, SMS
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
