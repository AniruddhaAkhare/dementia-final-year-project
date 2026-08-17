from fastapi import APIRouter, HTTPException
from fastapi.responses import Response
from app.storage.base import get_storage_provider

router = APIRouter(prefix="/documents", tags=["Documents & File Access"])

@router.get("/file")
async def get_document_file(path: str):
    storage = get_storage_provider()
    try:
        file_bytes = storage.get_file(path)
        content_type = "application/octet-stream"
        if path.endswith(".png"):
            content_type = "image/png"
        elif path.endswith(".jpg") or path.endswith(".jpeg"):
            content_type = "image/jpeg"
        elif path.endswith(".pdf"):
            content_type = "application/pdf"
        
        return Response(content=file_bytes, media_type=content_type)
    except Exception as e:
        raise HTTPException(status_code=404, detail="File not found or unreadable.")
