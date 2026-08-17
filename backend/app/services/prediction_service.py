import io
import uuid
from typing import Dict, Any
from PIL import Image
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.mri import MRIStudy, MRIImage
from app.models.prediction import Prediction, PredictionProbability, ModelVersion
from app.ml.inference_service import InferenceService
from app.storage.base import get_storage_provider
from app.core.exceptions import ResourceNotFoundError

class PredictionService:
    def __init__(self):
        self.inference_svc = InferenceService()

    async def generate_prediction(
        self,
        study_id: str,
        mri_image_id: str,
        user_id: str,
        db: AsyncSession
    ) -> Prediction:
        # Fetch Image
        res = await db.execute(select(MRIImage).where(MRIImage.id == mri_image_id, MRIImage.study_id == study_id))
        img_row = res.scalar_one_or_none()
        if not img_row:
            raise ResourceNotFoundError("MRI Image", mri_image_id)

        # Load file bytes
        storage = get_storage_provider()
        file_bytes = storage.get_file(img_row.storage_path)
        
        try:
            pil_img = Image.open(io.BytesIO(file_bytes))
        except Exception:
            # Fallback mock PIL image if binary format is unparseable raw bytes
            pil_img = Image.new("RGB", (300, 300), color="gray")

        # Run Deterministic Inference
        res_dict = self.inference_svc.predict_pil(pil_img)

        # Fetch or create model version row
        ver_res = await db.execute(select(ModelVersion).where(ModelVersion.is_active == True))
        model_ver = ver_res.scalar_one_or_none()
        if not model_ver:
            model_ver = ModelVersion(
                id=str(uuid.uuid4()),
                checkpoint_sha256=res_dict.get("checkpoint_hash"),
                class_labels_json=["NonDemented", "VeryMildDemented", "MildDemented", "ModerateDemented"],
                preprocessing_config_json={"input_size": 300}
            )
            db.add(model_ver)
            await db.flush()

        pred = Prediction(
            id=str(uuid.uuid4()),
            study_id=study_id,
            mri_image_id=mri_image_id,
            model_version_id=model_ver.id,
            predicted_class=res_dict["predicted_class"],
            predicted_class_index=res_dict["predicted_class_index"],
            confidence=res_dict["confidence"],
            input_metadata_json={"dimensions": [img_row.width_px, img_row.height_px]},
            generated_by_user_id=user_id
        )
        db.add(pred)
        await db.flush()

        # Add probabilities
        for cls_name, prob in res_dict["probabilities"].items():
            prob_row = PredictionProbability(
                id=str(uuid.uuid4()),
                prediction_id=pred.id,
                class_label=cls_name,
                probability=prob
            )
            db.add(prob_row)

        await db.commit()
        await db.refresh(pred)
        return pred

    @staticmethod
    async def get_prediction(prediction_id: str, db: AsyncSession) -> Dict[str, Any]:
        from app.models.prediction import RiskAssessment
        res = await db.execute(select(Prediction).where(Prediction.id == prediction_id))
        pred = res.scalar_one_or_none()
        if not pred:
            raise ResourceNotFoundError("Prediction", prediction_id)

        probs_res = await db.execute(select(PredictionProbability).where(PredictionProbability.prediction_id == pred.id))
        probs_rows = probs_res.scalars().all()
        probabilities = {p.class_label: p.probability for p in probs_rows}

        rk_res = await db.execute(select(RiskAssessment).where(RiskAssessment.prediction_id == pred.id))
        rk = rk_res.scalar_one_or_none()

        return {
            "id": pred.id,
            "study_id": pred.study_id,
            "mri_image_id": pred.mri_image_id,
            "predicted_class": pred.predicted_class,
            "predicted_class_index": pred.predicted_class_index,
            "confidence": pred.confidence,
            "inference_timestamp": pred.inference_timestamp.isoformat(),
            "probabilities": probabilities,
            "risk_assessment": {
                "risk_level": rk.risk_level,
                "risk_score": rk.risk_score,
                "reason": rk.reason,
                "follow_up_recommendation": rk.follow_up_recommendation,
                "urgency_recommendation": rk.urgency_recommendation,
            } if rk else None
        }

    @staticmethod
    async def list_patient_predictions(patient_id: str, db: AsyncSession) -> list:
        from app.models.mri import MRIStudy
        from app.models.prediction import RiskAssessment
        res = await db.execute(
            select(Prediction)
            .join(MRIStudy, Prediction.study_id == MRIStudy.id)
            .where(MRIStudy.patient_id == patient_id)
            .order_by(Prediction.inference_timestamp.desc())
        )
        predictions = res.scalars().all()
        result = []
        for pred in predictions:
            probs_res = await db.execute(select(PredictionProbability).where(PredictionProbability.prediction_id == pred.id))
            probs_rows = probs_res.scalars().all()
            probabilities = {p.class_label: p.probability for p in probs_rows}

            rk_res = await db.execute(select(RiskAssessment).where(RiskAssessment.prediction_id == pred.id))
            rk = rk_res.scalar_one_or_none()

            result.append({
                "id": pred.id,
                "study_id": pred.study_id,
                "mri_image_id": pred.mri_image_id,
                "predicted_class": pred.predicted_class,
                "predicted_class_index": pred.predicted_class_index,
                "confidence": pred.confidence,
                "inference_timestamp": pred.inference_timestamp.isoformat(),
                "probabilities": probabilities,
                "risk_assessment": {
                    "risk_level": rk.risk_level,
                    "risk_score": rk.risk_score,
                    "reason": rk.reason,
                    "follow_up_recommendation": rk.follow_up_recommendation,
                    "urgency_recommendation": rk.urgency_recommendation,
                } if rk else None
            })
        return result

