from typing import Any, Dict, Optional
from fastapi import status

class AppError(Exception):
    """Base application exception with standardized code, message, and status code."""
    def __init__(
        self,
        message: str,
        code: str = "INTERNAL_ERROR",
        status_code: int = status.HTTP_500_INTERNAL_SERVER_ERROR,
        details: Optional[Dict[str, Any]] = None
    ):
        super().__init__(message)
        self.message = message
        self.code = code
        self.status_code = status_code
        self.details = details or {}

class AuthenticationError(AppError):
    def __init__(self, message: str = "Invalid credentials or authentication token.", details: Optional[Dict[str, Any]] = None):
        super().__init__(message=message, code="UNAUTHENTICATED", status_code=status.HTTP_401_UNAUTHORIZED, details=details)

class AuthorizationError(AppError):
    def __init__(self, message: str = "Permission denied for this resource.", reason: str = "FORBIDDEN", details: Optional[Dict[str, Any]] = None):
        d = details or {}
        d["reason"] = reason
        super().__init__(message=message, code="PERMISSION_DENIED", status_code=status.HTTP_403_FORBIDDEN, details=d)

class ResourceNotFoundError(AppError):
    def __init__(self, resource_name: str = "Resource", resource_id: Optional[str] = None):
        msg = f"{resource_name} not found" + (f" ({resource_id})" if resource_id else "")
        super().__init__(message=msg, code="NOT_FOUND", status_code=status.HTTP_404_NOT_FOUND)

class ConflictError(AppError):
    def __init__(self, message: str = "Resource already exists or conflict occurred."):
        super().__init__(message=message, code="CONFLICT", status_code=status.HTTP_409_CONFLICT)

class ValidationError(AppError):
    def __init__(self, message: str = "Validation error", details: Optional[Dict[str, Any]] = None):
        super().__init__(message=message, code="VALIDATION_ERROR", status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, details=details)

class RateLimitExceededError(AppError):
    def __init__(self, message: str = "Rate limit exceeded. Please try again later."):
        super().__init__(message=message, code="RATE_LIMIT_EXCEEDED", status_code=status.HTTP_429_TOO_MANY_REQUESTS)

class ModelLoadError(AppError):
    def __init__(self, message: str = "Failed to load ML model checkpoint or configuration."):
        super().__init__(message=message, code="MODEL_LOAD_ERROR", status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)

class ModelInferenceError(AppError):
    def __init__(self, message: str = "Inference execution failed."):
        super().__init__(message=message, code="INFERENCE_ERROR", status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)

class StorageError(AppError):
    def __init__(self, message: str = "Storage action failed."):
        super().__init__(message=message, code="STORAGE_ERROR", status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)
