from app.core.logging import logger

async def run_mri_quality_check(mri_image_id: str):
    logger.info(f"Running background image quality validation on MRI {mri_image_id}")

async def run_rag_document_ingestion(document_id: str):
    logger.info(f"Ingesting & embedding RAG document {document_id}")

async def run_risk_alert_dispatch(risk_assessment_id: str):
    logger.info(f"Dispatching high risk notifications for assessment {risk_assessment_id}")
