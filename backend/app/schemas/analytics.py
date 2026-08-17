from typing import Optional, List, Dict, Any
from pydantic import BaseModel

class PatientAnalyticsResponse(BaseModel):
    patient_id: str
    prediction_trend: List[Dict[str, Any]]
    mri_timeline: List[Dict[str, Any]]
    cognitive_scores_history: List[Dict[str, Any]]
    follow_up_adherence_rate: float
    summary: Dict[str, Any]

class DoctorAnalyticsResponse(BaseModel):
    doctor_id: str
    total_patients: int
    stage_distribution: Dict[str, int]
    high_risk_patients_count: int
    recent_predictions: List[Dict[str, Any]]

class RadiologistAnalyticsResponse(BaseModel):
    radiologist_id: str
    total_assigned_scans: int
    completed_scans_count: int
    pending_scans_count: int
    scan_breakdown: Dict[str, int]

class LabTechnicianAnalyticsResponse(BaseModel):
    technician_id: str
    total_orders: int
    completed_orders: int
    pending_orders: int
    rescan_requests: int
