from typing import Optional, List, Dict, Any
from pydantic import BaseModel

class MRIStudyCreate(BaseModel):
    patient_id: str
    study_type: str = "SINGLE_IMAGE"  # DICOM_SERIES, SINGLE_IMAGE
    modality: str = "MRI"
    study_date: Optional[str] = None
    notes: Optional[str] = None

class MRIStudyResponse(BaseModel):
    id: str
    patient_id: str
    uploaded_by_user_id: str
    study_type: str
    classification_strategy: str
    status: str
    notes: Optional[str] = None
    images_count: int = 0
    created_at: str

class ScanOrderCreate(BaseModel):
    patient_id: str
    assigned_technician_id: Optional[str] = None
    order_type: str = "MRI"
    priority: str = "ROUTINE"
    notes: Optional[str] = None
