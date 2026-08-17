from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.security.dependencies import get_current_user
from app.models.user import User
from app.schemas.rag import RAGDocumentCreate, RAGQueryRequest
from app.services.rag_service import RAGService

router = APIRouter(prefix="/rag", tags=["Medical RAG Knowledge Base"])

@router.post("/documents", status_code=status.HTTP_201_CREATED)
async def ingest_document(req: RAGDocumentCreate, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    return await RAGService.ingest_document(req, current_user.id, db)

@router.post("/query")
async def query_rag(req: RAGQueryRequest, db: AsyncSession = Depends(get_db)):
    return await RAGService.query_rag(req.query_text, req.top_k, db)
