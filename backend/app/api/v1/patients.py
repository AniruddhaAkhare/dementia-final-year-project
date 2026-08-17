from fastapi import APIRouter, Depends, status
from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.security.dependencies import get_current_user, require_roles
from app.security.permissions import PermissionEngine
from app.models.user import User
from app.schemas.patient import (
    PatientProfileUpdate, MedicalHistoryCreate, FamilyHistoryCreate,
    LifestyleUpdate, MedicationCreate, CognitiveAssessmentCreate, ClinicalNoteCreate
)
from app.services.patient_service import PatientService

router = APIRouter(prefix="/patients", tags=["Patients"])

@router.get("/me/dashboard")
async def get_patient_dashboard(current_user: User = Depends(require_roles("PATIENT")), db: AsyncSession = Depends(get_db)):
    patient_id = current_user.patient_profile.id if current_user.patient_profile else ""
    profile = await PatientService.get_patient_profile(patient_id, db) if patient_id else None
    medical_history = await PatientService.get_medical_history(patient_id, db) if patient_id else []
    family_history = await PatientService.get_family_history(patient_id, db) if patient_id else []

    latest_pred = None
    if patient_id:
        from app.models.prediction import Prediction, RiskAssessment
        from app.models.mri import MRIStudy
        pr_res = await db.execute(
            select(Prediction)
            .join(MRIStudy, Prediction.study_id == MRIStudy.id)
            .where(MRIStudy.patient_id == patient_id)
            .order_by(Prediction.inference_timestamp.desc())
            .limit(1)
        )
        p = pr_res.scalar_one_or_none()
        if p:
            rk_res = await db.execute(select(RiskAssessment).where(RiskAssessment.prediction_id == p.id))
            rk = rk_res.scalar_one_or_none()
            latest_pred = {
                "predicted_class": p.predicted_class,
                "confidence": p.confidence,
                "risk_level": rk.risk_level if rk else "LOW"
            }

    return {
        "profile": profile,
        "medical_history": medical_history,
        "family_history": family_history,
        "latest_ai_prediction": latest_pred
    }

@router.get("/me/profile")
async def get_my_patient_profile(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    patient_id = current_user.patient_profile.id if current_user.patient_profile else current_user.id
    return await PatientService.get_patient_profile(patient_id, db)

@router.get("/{patient_id}")
async def get_patient_by_id(patient_id: str, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    PermissionEngine.verify_patient_access(current_user, patient_id)
    return await PatientService.get_patient_profile(patient_id, db)

@router.patch("/{patient_id}")
async def update_patient(patient_id: str, req: PatientProfileUpdate, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    PermissionEngine.verify_patient_access(current_user, patient_id)
    return await PatientService.update_patient_profile(patient_id, req, db)

@router.get("/{patient_id}/medical-history")
async def get_medical_history(patient_id: str, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    PermissionEngine.verify_patient_access(current_user, patient_id)
    return await PatientService.get_medical_history(patient_id, db)

@router.post("/{patient_id}/medical-history")
async def add_medical_history(patient_id: str, req: MedicalHistoryCreate, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    PermissionEngine.verify_patient_access(current_user, patient_id)
    return await PatientService.add_medical_history(patient_id, req, current_user.id, db)

@router.post("/{patient_id}/family-history")
async def add_family_history(patient_id: str, req: FamilyHistoryCreate, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    PermissionEngine.verify_patient_access(current_user, patient_id)
    return await PatientService.add_family_history(patient_id, req, db)

@router.put("/{patient_id}/lifestyle")
async def update_lifestyle(patient_id: str, req: LifestyleUpdate, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    PermissionEngine.verify_patient_access(current_user, patient_id)
    return await PatientService.update_lifestyle(patient_id, req, db)

@router.get("/{patient_id}/medications")
async def get_medications(patient_id: str, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    PermissionEngine.verify_patient_access(current_user, patient_id)
    return await PatientService.get_medications(patient_id, db)

@router.post("/{patient_id}/medications")
async def add_medication(patient_id: str, req: MedicationCreate, current_user: User = Depends(require_roles("DOCTOR")), db: AsyncSession = Depends(get_db)):
    doc_id = current_user.doctor_profile.id if current_user.doctor_profile else None
    return await PatientService.add_medication(patient_id, req, doc_id, db)

@router.post("/{patient_id}/cognitive-assessments")
async def record_cognitive_assessment(patient_id: str, req: CognitiveAssessmentCreate, current_user: User = Depends(require_roles("DOCTOR")), db: AsyncSession = Depends(get_db)):
    return await PatientService.record_cognitive_assessment(patient_id, req, current_user.id, db)

@router.get("/{patient_id}/predictions")
async def list_patient_predictions(patient_id: str, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    from app.services.prediction_service import PredictionService
    return await PredictionService.list_patient_predictions(patient_id, db)

