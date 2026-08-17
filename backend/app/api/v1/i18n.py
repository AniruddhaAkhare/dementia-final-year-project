from fastapi import APIRouter
from app.core.i18n import get_bundle

router = APIRouter(prefix="/i18n", tags=["Localization & Multilingual"])

@router.get("/{lang}/strings")
async def get_localization_strings(lang: str = "en"):
    return get_bundle(lang)
