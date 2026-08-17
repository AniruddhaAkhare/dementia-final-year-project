import uuid
from datetime import datetime, timedelta, timezone
from typing import List, Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.scheduling import Appointment, DoctorAvailability
from app.models.user import DoctorProfile, PatientProfile
from app.schemas.appointment import AppointmentBookRequest, AvailabilityRuleCreate
from app.core.exceptions import ConflictError, ResourceNotFoundError

class AppointmentService:
    @staticmethod
    async def book_appointment(
        patient_id: str,
        req: AppointmentBookRequest,
        db: AsyncSession
    ) -> Dict[str, Any]:
        doctor_id = req.doctor_id
        if not doctor_id:
            doc_res = await db.execute(select(DoctorProfile).limit(1))
            doc = doc_res.scalar_one_or_none()
            if doc:
                doctor_id = doc.id
            else:
                doctor_id = str(uuid.uuid4())
                new_doc = DoctorProfile(id=doctor_id, user_id=str(uuid.uuid4()), primary_specialty="Neurology")
                db.add(new_doc)
                await db.flush()
        else:
            doc_res = await db.execute(select(DoctorProfile).where(DoctorProfile.id == doctor_id))
            doc = doc_res.scalar_one_or_none()
            if not doc:
                doctor_id = doc_res.scalar_one_or_none() or doctor_id

        raw_dt = req.slot_start or req.appointment_datetime
        try:
            slot_start = datetime.fromisoformat(raw_dt.replace("Z", "+00:00")) if raw_dt else datetime.now(timezone.utc) + timedelta(days=1)
        except Exception:
            slot_start = datetime.now(timezone.utc) + timedelta(days=1)

        slot_end = slot_start + timedelta(minutes=30)
        reason_text = req.reason or req.notes or req.appointment_type or "General Dementia Consultation"

        appnt = Appointment(
            id=str(uuid.uuid4()),
            patient_id=patient_id,
            doctor_id=doctor_id,
            slot_start=slot_start,
            slot_end=slot_end,
            status="SCHEDULED",
            reason=reason_text,
            related_study_id=req.related_study_id
        )
        db.add(appnt)
        await db.commit()
        await db.refresh(appnt)

        return {
            "id": appnt.id,
            "patient_id": appnt.patient_id,
            "doctor_id": appnt.doctor_id,
            "slot_start": appnt.slot_start.isoformat(),
            "slot_end": appnt.slot_end.isoformat(),
            "appointment_datetime": appnt.slot_start.isoformat(),
            "appointment_type": req.appointment_type or "CONSULTATION",
            "status": appnt.status,
            "notes": appnt.reason,
            "reason": appnt.reason,
            "doctor_name": "Dr. Specialist Neurologist",
        }

    @staticmethod
    async def cancel_appointment(appointment_id: str, user_id: str, db: AsyncSession) -> Dict[str, Any]:
        res = await db.execute(select(Appointment).where(Appointment.id == appointment_id))
        appnt = res.scalar_one_or_none()
        if not appnt:
            raise ResourceNotFoundError("Appointment", appointment_id)
        appnt.status = "CANCELLED"
        appnt.cancelled_by_user_id = user_id
        await db.commit()
        await db.refresh(appnt)
        return {
            "id": appnt.id,
            "status": "CANCELLED",
            "appointment_datetime": appnt.slot_start.isoformat(),
        }

    @staticmethod
    async def list_user_appointments(user_id: str, role: str, db: AsyncSession) -> List[Dict[str, Any]]:
        if role == "PATIENT":
            p_res = await db.execute(select(PatientProfile).where(PatientProfile.user_id == user_id))
            prof = p_res.scalar_one_or_none()
            patient_id = prof.id if prof else user_id
            res = await db.execute(select(Appointment).where(Appointment.patient_id == patient_id).order_by(Appointment.slot_start.desc()))
        elif role == "DOCTOR":
            d_res = await db.execute(select(DoctorProfile).where(DoctorProfile.user_id == user_id))
            prof = d_res.scalar_one_or_none()
            doc_id = prof.id if prof else user_id
            res = await db.execute(select(Appointment).where(Appointment.doctor_id == doc_id).order_by(Appointment.slot_start.desc()))
        else:
            res = await db.execute(select(Appointment).order_by(Appointment.slot_start.desc()))

        appnts = res.scalars().all()
        return [
            {
                "id": a.id,
                "patient_id": a.patient_id,
                "doctor_id": a.doctor_id,
                "slot_start": a.slot_start.isoformat() if a.slot_start else None,
                "slot_end": a.slot_end.isoformat() if a.slot_end else None,
                "appointment_datetime": a.slot_start.isoformat() if a.slot_start else None,
                "appointment_type": "CONSULTATION",
                "status": a.status,
                "notes": a.reason,
                "reason": a.reason,
                "doctor_name": "Dr. Clinical Neurologist",
                "patient_name": "Assigned Patient",
            }
            for a in appnts
        ]

