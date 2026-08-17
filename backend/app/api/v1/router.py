from fastapi import APIRouter
from app.api.v1.auth import router as auth_router
from app.api.v1.users import router as users_router
from app.api.v1.patients import router as patients_router
from app.api.v1.doctors import router as doctors_router
from app.api.v1.lab import router as lab_router
from app.api.v1.mri import router as mri_router
from app.api.v1.predictions import router as predictions_router
from app.api.v1.xai import router as xai_router
from app.api.v1.brain import router as brain_router
from app.api.v1.reports import router as reports_router
from app.api.v1.medical_vault import router as vault_router
from app.api.v1.rag import router as rag_router
from app.api.v1.assistant import router as assistant_router
from app.api.v1.appointments import router as appointments_router
from app.api.v1.providers import router as providers_router
from app.api.v1.hospitals import router as hospitals_router
from app.api.v1.maps import router as maps_router
from app.api.v1.followups import router as followups_router
from app.api.v1.reminders import router as reminders_router
from app.api.v1.notifications import router as notifications_router
from app.api.v1.analytics import router as analytics_router
from app.api.v1.i18n import router as i18n_router
from app.api.v1.documents import router as documents_router

api_v1_router = APIRouter(prefix="/api/v1")

routers = [
    auth_router,
    users_router,
    patients_router,
    doctors_router,
    lab_router,
    mri_router,
    predictions_router,
    xai_router,
    brain_router,
    reports_router,
    vault_router,
    rag_router,
    assistant_router,
    appointments_router,
    providers_router,
    hospitals_router,
    maps_router,
    followups_router,
    reminders_router,
    notifications_router,
    analytics_router,
    i18n_router,
    documents_router
]

for r in routers:
    api_v1_router.include_router(r)
