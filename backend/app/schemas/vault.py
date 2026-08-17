from typing import Optional, List
from pydantic import BaseModel

class VaultItemCreateMetadata(BaseModel):
    category: str
    name: str
    description: Optional[str] = None
    document_date: Optional[str] = None
    doctor_name: Optional[str] = None
    hospital_name: Optional[str] = None
    tags: Optional[List[str]] = []

class VaultShareRequest(BaseModel):
    grantee_user_id: str
    expires_at_days: Optional[int] = 30

class VaultItemResponse(BaseModel):
    id: str
    patient_id: str
    category: str
    name: str
    description: Optional[str] = None
    document_date: Optional[str] = None
    upload_date: str
    doctor_name: Optional[str] = None
    hospital_name: Optional[str] = None
    tags: List[str]
    file_type: str
    file_size_bytes: int
    download_url: str
    preview_url: Optional[str] = None
    is_shared: bool = False
