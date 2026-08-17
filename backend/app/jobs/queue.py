from app.core.logging import logger

async def enqueue_task(task_name: str, **kwargs):
    """Simple async background task enqueuer."""
    logger.info(f"[JOB ENQUEUED] Task: {task_name} | Arguments: {kwargs}")
