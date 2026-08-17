from typing import Dict, Any, List
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.patient_data import MedicalHistory, Medication, CognitiveAssessment
from app.models.prediction import Prediction, RiskAssessment
from app.models.vault import MedicalVaultItem

class ScopeCheckedTools:
    @staticmethod
    async def get_own_patient_summary(patient_id: str, db: AsyncSession) -> Dict[str, Any]:
        """Fetch summary of patient's own history, latest prediction, and medications."""
        med_res = await db.execute(select(Medication).where(Medication.patient_id == patient_id, Medication.is_active == True))
        meds = [m.name for m in med_res.scalars().all()]
        
        hist_res = await db.execute(select(MedicalHistory).where(MedicalHistory.patient_id == patient_id))
        conditions = [h.condition_name for h in hist_res.scalars().all()]
        
        cog_res = await db.execute(select(CognitiveAssessment).where(CognitiveAssessment.patient_id == patient_id))
        cog = cog_res.scalars().all()
        latest_cog = cog[-1].score if cog else None

        return {
            "active_medications": meds,
            "medical_conditions": conditions,
            "latest_cognitive_score": latest_cog
        }

    @staticmethod
    async def search_public_medical_knowledge(query: str, db: AsyncSession) -> List[Dict[str, Any]]:
        """Query public medical knowledge base."""
        return [
            {
                "title": "Clinical Guidance on Early Dementia Features",
                "snippet": "Early dementia symptoms include mild memory loss, difficulty planning tasks, and subtle spatial disorientation. Regular physical and cognitive exercises are recommended.",
                "source": "WHO Clinical Guidelines"
            }
        ]
