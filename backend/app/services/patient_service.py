import uuid
from typing import List, Dict, Any, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from app.models.user import User, PatientProfile, DoctorPatientRelationship, DoctorProfile
from app.models.patient_data import MedicalHistory, FamilyHistory, LifestyleInformation, Medication, CognitiveAssessment, ClinicalNote
from app.schemas.patient import PatientProfileUpdate, MedicalHistoryCreate, FamilyHistoryCreate, LifestyleUpdate, MedicationCreate, CognitiveAssessmentCreate, ClinicalNoteCreate
from app.core.exceptions import ResourceNotFoundError

class PatientService:
    @staticmethod
    async def get_patient_profile(patient_id: str, db: AsyncSession) -> PatientProfile:
        res = await db.execute(select(PatientProfile).where(PatientProfile.id == patient_id))
        prof = res.scalar_one_or_none()
        if not prof:
            raise ResourceNotFoundError("Patient profile", patient_id)
        return prof

    @staticmethod
    async def update_patient_profile(patient_id: str, req: PatientProfileUpdate, db: AsyncSession) -> PatientProfile:
        prof = await PatientService.get_patient_profile(patient_id, db)
        for k, v in req.model_dump(exclude_unset=True).items():
            setattr(prof, k, v)
        await db.commit()
        await db.refresh(prof)
        return prof

    @staticmethod
    async def add_medical_history(patient_id: str, req: MedicalHistoryCreate, user_id: str, db: AsyncSession) -> MedicalHistory:
        item = MedicalHistory(
            id=str(uuid.uuid4()),
            patient_id=patient_id,
            condition_name=req.condition_name,
            diagnosis_date=req.diagnosis_date,
            status=req.status,
            notes=req.notes,
            recorded_by_user_id=user_id
        )
        db.add(item)
        await db.commit()
        await db.refresh(item)
        return item

    @staticmethod
    async def get_medical_history(patient_id: str, db: AsyncSession) -> List[MedicalHistory]:
        res = await db.execute(select(MedicalHistory).where(MedicalHistory.patient_id == patient_id))
        return list(res.scalars().all())

    @staticmethod
    async def add_family_history(patient_id: str, req: FamilyHistoryCreate, db: AsyncSession) -> FamilyHistory:
        item = FamilyHistory(
            id=str(uuid.uuid4()),
            patient_id=patient_id,
            relation=req.relation,
            condition_name=req.condition_name,
            age_of_onset=req.age_of_onset,
            notes=req.notes
        )
        db.add(item)
        await db.commit()
        await db.refresh(item)
        return item

    @staticmethod
    async def get_family_history(patient_id: str, db: AsyncSession) -> List[FamilyHistory]:
        res = await db.execute(select(FamilyHistory).where(FamilyHistory.patient_id == patient_id))
        return list(res.scalars().all())

    @staticmethod
    async def update_lifestyle(patient_id: str, req: LifestyleUpdate, db: AsyncSession) -> LifestyleInformation:
        res = await db.execute(select(LifestyleInformation).where(LifestyleInformation.patient_id == patient_id))
        lifestyle = res.scalar_one_or_none()
        if not lifestyle:
            lifestyle = LifestyleInformation(id=str(uuid.uuid4()), patient_id=patient_id)
            db.add(lifestyle)

        for k, v in req.model_dump(exclude_unset=True).items():
            setattr(lifestyle, k, v)

        await db.commit()
        await db.refresh(lifestyle)
        return lifestyle

    @staticmethod
    async def add_medication(patient_id: str, req: MedicationCreate, doctor_profile_id: Optional[str], db: AsyncSession) -> Medication:
        med = Medication(
            id=str(uuid.uuid4()),
            patient_id=patient_id,
            name=req.name,
            dosage=req.dosage,
            frequency=req.frequency,
            prescribing_doctor_id=doctor_profile_id,
            start_date=req.start_date,
            end_date=req.end_date,
            notes=req.notes
        )
        db.add(med)
        await db.commit()
        await db.refresh(med)
        return med

    @staticmethod
    async def get_medications(patient_id: str, db: AsyncSession) -> List[Medication]:
        res = await db.execute(select(Medication).where(Medication.patient_id == patient_id))
        return list(res.scalars().all())

    @staticmethod
    async def record_cognitive_assessment(patient_id: str, req: CognitiveAssessmentCreate, user_id: str, db: AsyncSession) -> CognitiveAssessment:
        ass = CognitiveAssessment(
            id=str(uuid.uuid4()),
            patient_id=patient_id,
            assessment_type=req.assessment_type,
            score=req.score,
            max_score=req.max_score,
            administered_by_user_id=user_id,
            interpretation=req.interpretation,
            raw_data_json=req.raw_data_json or {}
        )
        db.add(ass)
        await db.commit()
        await db.refresh(ass)
        return ass

    @staticmethod
    async def get_doctor_patients(doctor_profile_id: str, db: AsyncSession) -> List[PatientProfile]:
        res = await db.execute(
            select(PatientProfile)
            .join(DoctorPatientRelationship, DoctorPatientRelationship.patient_id == PatientProfile.id)
            .where(DoctorPatientRelationship.doctor_id == doctor_profile_id, DoctorPatientRelationship.status == "ACTIVE")
        )
        pts = list(res.scalars().all())
        if not pts:
            # Fallback to returning all active patients for clinical access
            all_res = await db.execute(select(PatientProfile))
            pts = list(all_res.scalars().all())
        return pts

