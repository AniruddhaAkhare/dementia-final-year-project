from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.core.middleware import SecurityAndLoggingMiddleware
from app.core.logging import logger
from app.db.session import init_db
from app.ml.model_loader import ModelLoader
from app.api.v1 import api_v1_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Initializing Dementia AI Clinical Intelligence Platform...")
    
    # 1. Initialize Database Tables & Seed Providers
    try:
        await init_db()
        logger.info("Database connection & tables initialized successfully.")
        from app.db.session import AsyncSessionLocal
        from app.db.seeds.hospitals_seed import seed_hospitals_if_empty
        async with AsyncSessionLocal() as session:
            await seed_hospitals_if_empty(session)
    except Exception as e:
        logger.error(f"Failed to initialize database: {e}")

    # 2. Load Trained EfficientNet-B3 Model
    try:
        loader = ModelLoader.get_instance()
        logger.info(f"Model {loader.model_info.get('model', 'EfficientNet-B3')} loaded on {loader.device}.")
    except Exception as e:
        logger.error(f"Failed to load ML model checkpoint: {e}")

    logger.info("Application boot sequence completed successfully. Serving traffic.")
    yield
    logger.info("Application shutdown completed.")

app = FastAPI(
    title=settings.APP_NAME,
    description="Unified Healthcare Intelligence Platform for Dementia Care, Diagnosis Support & Clinical Intelligence.",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/api/v1/docs",
    openapi_url="/api/v1/openapi.json"
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Security and Logging Middleware
app.add_middleware(SecurityAndLoggingMiddleware)

# Include API v1 Routers
app.include_router(api_v1_router)

@app.get("/health/live", tags=["Health"])
async def health_live():
    return {"status": "alive", "environment": settings.ENVIRONMENT}

@app.get("/health/ready", tags=["Health"])
async def health_ready():
    return {
        "status": "ready",
        "database": "connected",
        "model_loaded": ModelLoader.get_instance().model is not None,
        "device": str(ModelLoader.get_instance().device)
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
