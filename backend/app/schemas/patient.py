from typing import Optional, List, Any, Dict
from pydantic import BaseModel

class PatientProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    date_of_birth: Optional[str] = None
    sex: Optional[str] = None
    blood_group: Optional[str] = None
    height_cm: Optional[float] = None
    weight_kg: Optional[float] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    country: Optional[str] = None
    postal_code: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    insurance_provider: Optional[str] = None
    insurance_id: Optional[str] = None

class MedicalHistoryCreate(BaseModel):
    condition_name: str
    diagnosis_date: Optional[str] = None
    status: str = "ACTIVE"
    notes: Optional[str] = None

class FamilyHistoryCreate(BaseModel):
    relation: str
    condition_name: str
    age_of_onset: Optional[int] = None
    notes: Optional[str] = None

class LifestyleUpdate(BaseModel):
    smoking_status: Optional[str] = None
    alcohol_use: Optional[str] = None
    physical_activity_level: Optional[str] = None
    diet_type: Optional[str] = None
    sleep_hours_avg: Optional[float] = None
    occupation: Optional[str] = None
    stress_level: Optional[str] = None

class MedicationCreate(BaseModel):
    name: str
    dosage: str
    frequency: str
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    notes: Optional[str] = None

class CognitiveAssessmentCreate(BaseModel):
    assessment_type: str  # MMSE, MOCA, CDR, OTHER
    score: float
    max_score: float = 30.0
    interpretation: Optional[str] = None
    raw_data_json: Optional[Dict[str, Any]] = None

class ClinicalNoteCreate(BaseModel):
    note_type: str = "CONSULTATION"
    content: str
    related_appointment_id: Optional[str] = None
