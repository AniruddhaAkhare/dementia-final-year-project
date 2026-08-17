from typing import Optional, Dict, Any, List
from pydantic import BaseModel, Field

class ReportCreateRequest(BaseModel):
    patient_id: str
    study_id: Optional[str] = None
    prediction_id: Optional[str] = None

class ReportUpdateRequest(BaseModel):
    disease_stage_explanation: Optional[str] = None
    suggested_next_steps: Optional[str] = None
    precautions: Optional[str] = None
    general_medical_information: Optional[str] = None

class ReportResponse(BaseModel):
    id: str
    patient_id: str
    study_id: Optional[str] = None
    prediction_id: Optional[str] = None
    author_user_id: str
    status: str
    version_number: int
    report_body: Dict[str, Any]
    pdf_download_url: Optional[str] = None
    created_at: str
