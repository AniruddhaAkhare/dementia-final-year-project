from typing import Optional, List
from pydantic import BaseModel

class AvailabilityRuleCreate(BaseModel):
    day_of_week: Optional[str] = "Monday"
    specific_date: Optional[str] = None
    start_time: str = "09:00"
    end_time: str = "17:00"
    slot_duration_minutes: int = 30

class AppointmentBookRequest(BaseModel):
    doctor_id: Optional[str] = None
    patient_id: Optional[str] = None
    slot_start: Optional[str] = None
    appointment_datetime: Optional[str] = None
    reason: Optional[str] = None
    notes: Optional[str] = None
    appointment_type: Optional[str] = None
    related_study_id: Optional[str] = None


class AppointmentResponse(BaseModel):
    id: str
    patient_id: str
    doctor_id: str
    doctor_name: str
    patient_name: str
    slot_start: str
    slot_end: str
    status: str
    reason: Optional[str] = None
    created_at: str

class FollowUpCreate(BaseModel):
    patient_id: str
    follow_up_type: str = "APPOINTMENT"
    recommended_date: str
    interval_description: Optional[str] = None
