import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, ForeignKey, Integer, JSON, Text
from app.db.base import Base

def generate_uuid():
    return str(uuid.uuid4())

class MRIStudy(Base):
    __tablename__ = "mri_studies"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    patient_id = Column(String(36), ForeignKey("patient_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    uploaded_by_user_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    study_type = Column(String(50), default="SINGLE_IMAGE")  # DICOM_SERIES, SINGLE_IMAGE
    modality = Column(String(50), default="MRI")
    classification_strategy = Column(String(50), default="SINGLE_SLICE")  # SINGLE_SLICE, MULTI_SLICE_AGGREGATE
    study_date = Column(String(50), nullable=True)
    source = Column(String(50), default="PATIENT_UPLOAD")  # PATIENT_UPLOAD, LAB_UPLOAD, RADIOLOGIST_UPLOAD
    status = Column(String(50), default="PROCESSED")  # UPLOADED, VALIDATING, PROCESSING, PROCESSED, FAILED, NEEDS_RESCAN
    assigned_radiologist_id = Column(String(36), ForeignKey("radiologist_profiles.id"), nullable=True)
    dicom_series_instance_uid = Column(String(255), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)


class MRIImage(Base):
    __tablename__ = "mri_images"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    study_id = Column(String(36), ForeignKey("mri_studies.id", ondelete="CASCADE"), nullable=False, index=True)
    sop_instance_uid = Column(String(255), nullable=True)
    sequence_index = Column(Integer, default=0)
    plane = Column(String(50), default="AXIAL")  # AXIAL, CORONAL, SAGITTAL, UNKNOWN
    file_format = Column(String(50), default="PNG")  # DICOM, PNG, JPEG
    storage_path = Column(String(500), nullable=False)
    thumbnail_path = Column(String(500), nullable=True)
    width_px = Column(Integer, nullable=True)
    height_px = Column(Integer, nullable=True)
    dicom_metadata_json = Column(JSON, nullable=True)
    quality_check_status = Column(String(50), default="PASSED")  # PENDING, PASSED, FAILED
    quality_issues_json = Column(JSON, nullable=True)
    checksum_sha256 = Column(String(64), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)


class ScanOrder(Base):
    __tablename__ = "scan_orders"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    patient_id = Column(String(36), ForeignKey("patient_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    ordered_by_user_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    assigned_technician_id = Column(String(36), ForeignKey("lab_technician_profiles.id"), nullable=True)
    order_type = Column(String(50), default="MRI")
    status = Column(String(50), default="UNASSIGNED")  # UNASSIGNED, ASSIGNED, IN_PROGRESS, COMPLETED, FAILED, RESCAN_REQUIRED
    resulting_study_id = Column(String(36), ForeignKey("mri_studies.id"), nullable=True)
    priority = Column(String(50), default="ROUTINE")  # ROUTINE, URGENT
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
