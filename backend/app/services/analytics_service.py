from typing import Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.models.prediction import Prediction, RiskAssessment
from app.models.mri import MRIStudy, ScanOrder
from app.models.user import PatientProfile, DoctorProfile, DoctorPatientRelationship
from app.models.patient_data import CognitiveAssessment

class AnalyticsService:
    @staticmethod
    async def get_patient_analytics(patient_id: str, db: AsyncSession) -> Dict[str, Any]:
        # Predictions & Trend
        preds_res = await db.execute(
            select(Prediction)
            .join(MRIStudy, Prediction.study_id == MRIStudy.id)
            .where(MRIStudy.patient_id == patient_id)
            .order_by(Prediction.inference_timestamp.asc())
        )
        preds = preds_res.scalars().all()

        trend = [
            {
                "date": p.inference_timestamp.strftime("%Y-%m-%d"),
                "predicted_class": p.predicted_class,
                "confidence": p.confidence
            }
            for p in preds
        ]

        # MRI Studies timeline
        studies_res = await db.execute(
            select(MRIStudy)
            .where(MRIStudy.patient_id == patient_id)
            .order_by(MRIStudy.created_at.asc())
        )
        studies = studies_res.scalars().all()
        mri_timeline = [
            {
                "date": s.created_at.strftime("%Y-%m-%d"),
                "study_type": f"MRI {s.study_type} Scan",
                "status": s.status
            }
            for s in studies
        ]

        # Cognitive assessments history
        cog_res = await db.execute(
            select(CognitiveAssessment)
            .where(CognitiveAssessment.patient_id == patient_id)
            .order_by(CognitiveAssessment.assessment_date.asc())
        )
        cog_assessments = cog_res.scalars().all()
        cog_history = [
            {
                "date": c.assessment_date.strftime("%Y-%m-%d"),
                "score": c.score,
                "max_score": c.max_score
            }
            for c in cog_assessments
        ]

        latest_stage = trend[-1]["predicted_class"] if trend else "None"
        total_scans = len(studies)

        return {
            "patient_id": patient_id,
            "prediction_trend": trend,
            "mri_timeline": mri_timeline,
            "cognitive_scores_history": cog_history,
            "follow_up_adherence_rate": 1.0 if total_scans > 0 else 0.0,
            "summary": {
                "total_scans": total_scans,
                "latest_stage": latest_stage
            }
        }

    @staticmethod
    async def get_doctor_analytics(doctor_profile_id: str, db: AsyncSession) -> Dict[str, Any]:
        # Count total active assigned patients
        pats_count_res = await db.execute(
            select(func.count(DoctorPatientRelationship.id))
            .where(DoctorPatientRelationship.doctor_id == doctor_profile_id, DoctorPatientRelationship.status == "ACTIVE")
        )
        total_patients = pats_count_res.scalar() or 0

        # Stage distribution & high risk count
        rel_subquery = (
            select(DoctorPatientRelationship.patient_id)
            .where(DoctorPatientRelationship.doctor_id == doctor_profile_id, DoctorPatientRelationship.status == "ACTIVE")
        )
        
        preds_res = await db.execute(
            select(Prediction.predicted_class, func.count(Prediction.id))
            .join(MRIStudy, Prediction.study_id == MRIStudy.id)
            .where(MRIStudy.patient_id.in_(rel_subquery))
            .group_by(Prediction.predicted_class)
        )
        stage_dist = {"NonDemented": 0, "VeryMildDemented": 0, "MildDemented": 0, "ModerateDemented": 0}
        for cls, count in preds_res.all():
            if cls in stage_dist:
                stage_dist[cls] = count

        high_risk_res = await db.execute(
            select(func.count(RiskAssessment.id))
            .join(Prediction, RiskAssessment.prediction_id == Prediction.id)
            .join(MRIStudy, Prediction.study_id == MRIStudy.id)
            .where(
                MRIStudy.patient_id.in_(rel_subquery),
                RiskAssessment.risk_level.in_(["HIGH", "CRITICAL"])
            )
        )
        high_risk_count = high_risk_res.scalar() or 0

        return {
            "doctor_id": doctor_profile_id,
            "total_patients": total_patients,
            "stage_distribution": stage_dist,
            "high_risk_patients_count": high_risk_count,
            "recent_predictions": []
        }

    @staticmethod
    async def get_radiologist_analytics(radiologist_profile_id: str, db: AsyncSession) -> Dict[str, Any]:
        total_scans_res = await db.execute(select(func.count(MRIStudy.id)))
        total_scans = total_scans_res.scalar() or 0

        completed_res = await db.execute(select(func.count(MRIStudy.id)).where(MRIStudy.status == "PROCESSED"))
        completed_scans = completed_res.scalar() or 0

        pending_scans = total_scans - completed_scans

        return {
            "radiologist_id": radiologist_profile_id,
            "total_assigned_scans": total_scans,
            "completed_scans_count": completed_scans,
            "pending_scans_count": pending_scans,
            "scan_breakdown": {"AXIAL": total_scans, "SAGITTAL": 0, "CORONAL": 0}
        }

    @staticmethod
    async def get_lab_analytics(technician_profile_id: str, db: AsyncSession) -> Dict[str, Any]:
        orders_res = await db.execute(select(ScanOrder))
        orders = orders_res.scalars().all()
        total = len(orders)
        completed = sum(1 for o in orders if o.status == "COMPLETED")
        pending = total - completed

        return {
            "technician_id": technician_profile_id,
            "total_orders": total,
            "completed_orders": completed,
            "pending_orders": pending,
            "rescan_requests": 0
        }

