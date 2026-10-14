import time
import uuid
from fastapi import Request, Response, status
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from app.core.exceptions import AppError
from app.core.logging import logger

class SecurityAndLoggingMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        request_id = str(uuid.uuid4())
        request.state.request_id = request_id
        start_time = time.time()
        
        try:
            response: Response = await call_next(request)
            process_time = (time.time() - start_time) * 1000
            response.headers["X-Request-ID"] = request_id
            response.headers["X-Response-Time-MS"] = f"{process_time:.2f}"
            logger.info(f"[{request_id}] {request.method} {request.url.path} -> {response.status_code} ({process_time:.2f}ms)")
            return response
        except Exception as exc:
            process_time = (time.time() - start_time) * 1000
            if isinstance(exc, AppError):
                logger.warning(f"[{request_id}] AppError: {exc.code} - {exc.message}")
                return JSONResponse(
                    status_code=exc.status_code,
                    content={
                        # "detail" key is what the frontend expects (standard FastAPI convention)
                        "detail": exc.message,
                        "error": {
                            "code": exc.code,
                            "message": exc.message,
                            "details": exc.details,
                            "request_id": request_id
                        }
                    }
                )
            
            logger.error(f"[{request_id}] Unhandled Exception: {exc}", exc_info=True)
            return JSONResponse(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                content={
                    "detail": "An unexpected internal server error occurred.",
                    "error": {
                        "code": "INTERNAL_ERROR",
                        "message": "An unexpected internal server error occurred.",
                        "request_id": request_id
                    }
                }
            )
