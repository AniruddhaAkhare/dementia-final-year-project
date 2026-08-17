from typing import Optional, List, Dict, Any
from pydantic import BaseModel

class RAGDocumentCreate(BaseModel):
    title: str
    source_type: str = "CLINICAL_GUIDELINE"
    source_url: Optional[str] = None
    language: str = "en"
    content: Optional[str] = None

class RAGQueryRequest(BaseModel):
    query_text: str
    top_k: int = 5
    source_type_filter: Optional[str] = None
    language: str = "en"

class RAGQueryResponse(BaseModel):
    query: str
    retrieved_chunks: List[Dict[str, Any]]
    citations: List[Dict[str, Any]]
