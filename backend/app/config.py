import os
from typing import List, Union
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

    # Core App Settings
    ENVIRONMENT: str = "development"
    APP_NAME: str = "Dementia AI Clinical Intelligence Platform"
    APP_SECRET_KEY: str = "dementia-ai-super-secret-jwt-key-change-in-production-2026"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 1 day for convenient dev/demo
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # Database
    DATABASE_URL: str = "sqlite+aiosqlite:///./dementia_platform.db"

    # Storage
    STORAGE_PROVIDER: str = "local"
    LOCAL_STORAGE_ROOT: str = "./storage"
    S3_BUCKET: str = ""
    S3_REGION: str = "us-east-1"

    # ML & Inference
    MODEL_ARTIFACT_DIR: str = "./exported_model"
    INFERENCE_DEVICE: str = "auto"
    INFERENCE_MAX_CONCURRENCY: int = 4
    AUTO_PREDICT_ON_UPLOAD: bool = True

    # LLM & AI Services
    GEMINI_API_KEY: str = ""
    LLM_PROVIDER: str = "gemini"
    EMBEDDING_PROVIDER: str = "gemini"
    VECTOR_DIM: int = 768

    # Maps & Places (OpenStreetMap / Nominatim / OSRM / Overpass)
    MAPS_PROVIDER: str = "osm"
    MAPS_API_KEY: str = ""
    NOMINATIM_URL: str = "https://nominatim.openstreetmap.org"
    OSRM_URL: str = "http://router.project-osrm.org"
    OVERPASS_URL: str = "https://overpass-api.de/api/interpreter"
    MAPS_USER_AGENT: str = "NeuroAI-DementiaPlatform/1.0 (contact@neuroai.clinical)"
    DISCOVERY_RADIUS_KM_DEFAULT: int = 50
    DISCOVERY_RADIUS_KM_MAX: int = 500

    # Security & CORS
    CORS_ALLOWED_ORIGINS: Union[str, List[str]] = [
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
    ]
    RATE_LIMIT_DEFAULT_PER_MINUTE: int = 120

    # Multilingual & Voice
    SUPPORTED_LANGUAGES: List[str] = ["en", "hi", "mr"]
    DEFAULT_LANGUAGE: str = "en"
    STT_PROVIDER: str = "mock"
    TTS_PROVIDER: str = "mock"

    @property
    def cors_origins_list(self) -> List[str]:
        if isinstance(self.CORS_ALLOWED_ORIGINS, str):
            return [origin.strip() for origin in self.CORS_ALLOWED_ORIGINS.split(",") if origin.strip()]
        return self.CORS_ALLOWED_ORIGINS

settings = Settings()
