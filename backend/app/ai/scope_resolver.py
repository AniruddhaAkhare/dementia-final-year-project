from typing import Dict, Any, List
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.user import User, DoctorPatientRelationship
from app.models.mri import MRIStudy

class AccessScope:
    def __init__(
        self,
        user_id: str,
        role: str,
        patient_ids: List[str],
        study_ids: List[str],
        vault_item_ids: List[str],
        document_scope: str = "PUBLIC_KNOWLEDGE_PLUS_PATIENT_RECORDS"
    ):
        self.user_id = user_id
        self.role = role
        self.patient_ids = patient_ids
        self.study_ids = study_ids
        self.vault_item_ids = vault_item_ids
        self.document_scope = document_scope

    def to_dict(self) -> Dict[str, Any]:
        return {
            "user_id": self.user_id,
            "role": self.role,
            "patient_ids": self.patient_ids,
            "study_ids": self.study_ids,
            "vault_item_ids": self.vault_item_ids,
            "document_scope": self.document_scope
        }

class ScopeResolver:
    @staticmethod
    async def resolve(user: User, db: AsyncSession) -> AccessScope:
        patient_ids = []
        study_ids = []
        vault_item_ids = []

        if user.role == "PATIENT":
            if user.patient_profile:
                patient_ids.append(user.patient_profile.id)
        elif user.role == "DOCTOR":
            if user.doctor_profile:
                res = await db.execute(
                    select(DoctorPatientRelationship.patient_id)
                    .where(DoctorPatientRelationship.doctor_id == user.doctor_profile.id, DoctorPatientRelationship.status == "ACTIVE")
                )
                patient_ids = list(res.scalars().all())
        elif user.role == "RADIOLOGIST":
            if user.radiologist_profile:
                res = await db.execute(
                    select(MRIStudy.id)
                    .where(MRIStudy.assigned_radiologist_id == user.radiologist_profile.id)
                )
                study_ids = list(res.scalars().all())
        elif user.role == "LAB_TECHNICIAN":
            pass

        return AccessScope(
            user_id=user.id,
            role=user.role,
            patient_ids=patient_ids,
            study_ids=study_ids,
            vault_item_ids=vault_item_ids
        )
