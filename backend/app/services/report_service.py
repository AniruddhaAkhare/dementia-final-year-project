import uuid
from datetime import datetime, timezone
from typing import Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.report import ClinicalReport
from app.models.user import PatientProfile, User
from app.models.prediction import Prediction, RiskAssessment
from app.core.i18n import get_translation

class ReportService:
    @staticmethod
    async def create_draft_report(
        patient_id: str,
        study_id: Optional[str],
        prediction_id: Optional[str],
        author_user_id: str,
        db: AsyncSession
    ) -> ClinicalReport:
        # Fetch Patient info
        p_res = await db.execute(select(PatientProfile).where(PatientProfile.id == patient_id))
        patient = p_res.scalar_one_or_none()

        pred_info = {}
        risk_info = {}

        if prediction_id:
            pr_res = await db.execute(select(Prediction).where(Prediction.id == prediction_id))
            pred = pr_res.scalar_one_or_none()
            if pred:
                pred_info = {
                    "predicted_class": pred.predicted_class,
                    "confidence": pred.confidence,
                    "inference_timestamp": pred.inference_timestamp.isoformat()
                }
                rk_res = await db.execute(select(RiskAssessment).where(RiskAssessment.prediction_id == pred.id))
                risk = rk_res.scalar_one_or_none()
                if risk:
                    risk_info = {
                        "risk_level": risk.risk_level,
                        "risk_score": risk.risk_score,
                        "reason": risk.reason,
                        "follow_up_recommendation": risk.follow_up_recommendation,
                        "urgency_recommendation": risk.urgency_recommendation
                    }

        disclaimer = get_translation("disclaimer", "en")

        report_body = {
            "patient_info": {
                "patient_id": patient_id,
                "name": patient.full_name if patient else "N/A",
                "date_of_birth": patient.date_of_birth if patient else "N/A"
            },
            "study_id": study_id,
            "prediction_summary": pred_info,
            "risk_summary": risk_info,
            "disease_stage_explanation": f"The automated analysis identified features associated with {pred_info.get('predicted_class', 'evaluation')}.",
            "suggested_next_steps": risk_info.get("follow_up_recommendation", "Consult with your specialist."),
            "precautions": "Maintain regular aerobic activity, balanced nutrition, and social cognitive engagement.",
            "general_medical_information": "Neurodegenerative assessment utilizes machine learning algorithms for pattern recognition across MRI slices.",
            "clinical_disclaimer": disclaimer
        }

        report = ClinicalReport(
            id=str(uuid.uuid4()),
            patient_id=patient_id,
            study_id=study_id,
            prediction_id=prediction_id,
            author_user_id=author_user_id,
            status="FINALIZED",  # Ready for demonstration
            report_body_json=report_body,
            version_number=1,
            finalized_at=datetime.now(timezone.utc)
        )
        db.add(report)
        await db.commit()
        await db.refresh(report)
        return report

    @staticmethod
    async def list_reports(patient_id: Optional[str], db: AsyncSession) -> list:
        stmt = select(ClinicalReport)
        if patient_id:
            stmt = stmt.where(ClinicalReport.patient_id == patient_id)
        stmt = stmt.order_by(ClinicalReport.created_at.desc())
        res = await db.execute(stmt)
        reports = res.scalars().all()
        return [
            {
                "id": r.id,
                "patient_id": r.patient_id,
                "study_id": r.study_id,
                "prediction_id": r.prediction_id,
                "author_user_id": r.author_user_id,
                "status": r.status,
                "version_number": r.version_number,
                "report_body": r.report_body_json or {},
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in reports
        ]

    @staticmethod
    async def get_report(report_id: str, db: AsyncSession) -> Dict[str, Any]:
        from app.core.exceptions import ResourceNotFoundError
        res = await db.execute(select(ClinicalReport).where(ClinicalReport.id == report_id))
        r = res.scalar_one_or_none()
        if not r:
            raise ResourceNotFoundError("Clinical Report", report_id)
        return {
            "id": r.id,
            "patient_id": r.patient_id,
            "study_id": r.study_id,
            "prediction_id": r.prediction_id,
            "author_user_id": r.author_user_id,
            "status": r.status,
            "version_number": r.version_number,
            "report_body": r.report_body_json or {},
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }

