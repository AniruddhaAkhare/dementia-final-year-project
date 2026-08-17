import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, ForeignKey, Integer, Float, JSON, Boolean, Text
from app.db.base import Base

def generate_uuid():
    return str(uuid.uuid4())

class ModelVersion(Base):
    __tablename__ = "model_versions"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    model_name = Column(String(100), default="efficientnet_b3_dementia_v1")
    architecture = Column(String(100), default="efficientnet_b3")
    checkpoint_sha256 = Column(String(64), nullable=True)
    class_labels_json = Column(JSON, nullable=False)
    preprocessing_config_json = Column(JSON, nullable=False)
    model_info_json = Column(JSON, nullable=True)
    loaded_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    is_active = Column(Boolean, default=True)


class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    mri_image_id = Column(String(36), ForeignKey("mri_images.id"), nullable=True)
    study_id = Column(String(36), ForeignKey("mri_studies.id", ondelete="CASCADE"), nullable=False, index=True)
    model_version_id = Column(String(36), ForeignKey("model_versions.id"), nullable=True)
    predicted_class = Column(String(50), nullable=False)  # NonDemented, VeryMildDemented, MildDemented, ModerateDemented
    predicted_class_index = Column(Integer, nullable=False)
    confidence = Column(Float, nullable=False)
    inference_timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    input_metadata_json = Column(JSON, nullable=True)
    aggregation_strategy = Column(String(50), nullable=True)
    generated_by_user_id = Column(String(36), ForeignKey("users.id"), nullable=True)


class PredictionProbability(Base):
    __tablename__ = "prediction_probabilities"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    prediction_id = Column(String(36), ForeignKey("predictions.id", ondelete="CASCADE"), nullable=False, index=True)
    class_label = Column(String(50), nullable=False)
    probability = Column(Float, nullable=False)


class RiskAssessment(Base):
    __tablename__ = "risk_assessments"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    prediction_id = Column(String(36), ForeignKey("predictions.id", ondelete="CASCADE"), unique=True, nullable=False)
    risk_level = Column(String(50), nullable=False)  # LOW, MODERATE, HIGH, CRITICAL
    risk_score = Column(Float, nullable=False)
    reason = Column(Text, nullable=False)
    follow_up_recommendation = Column(Text, nullable=False)
    urgency_recommendation = Column(String(50), default="ROUTINE")  # ROUTINE, SCHEDULE_SOON, URGENT, IMMEDIATE
    rule_set_version = Column(String(50), default="v1.0")
    computed_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)


class XAIResult(Base):
    __tablename__ = "xai_results"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    prediction_id = Column(String(36), ForeignKey("predictions.id", ondelete="CASCADE"), unique=True, nullable=False)
    method = Column(String(50), default="GRAD_CAM")
    target_layer = Column(String(100), default="features[-1]")
    target_class = Column(String(50), nullable=False)
    heatmap_storage_path = Column(String(500), nullable=False)
    overlay_storage_path = Column(String(500), nullable=False)
    confidence_of_explanation = Column(Float, nullable=True)
    generated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    generation_duration_ms = Column(Float, nullable=True)


class XAIRegion(Base):
    __tablename__ = "xai_regions"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    xai_result_id = Column(String(36), ForeignKey("xai_results.id", ondelete="CASCADE"), nullable=False, index=True)
    region_label = Column(String(255), nullable=False)
    importance_score = Column(Float, nullable=False)
    bounding_box_json = Column(JSON, nullable=True)
    atlas_reference = Column(String(255), nullable=True)
    is_estimated = Column(Boolean, default=True)


class BrainVisualization(Base):
    __tablename__ = "brain_visualizations"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    study_id = Column(String(36), ForeignKey("mri_studies.id", ondelete="CASCADE"), nullable=False, index=True)
    prediction_id = Column(String(36), ForeignKey("predictions.id"), nullable=True)
    viz_type = Column(String(50), default="TEMPLATE_3D_OVERLAY")
    model_asset_path = Column(String(500), nullable=True)
    overlay_data_json = Column(JSON, nullable=False)
    generated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    generation_status = Column(String(50), default="READY")  # PENDING, READY, FAILED
