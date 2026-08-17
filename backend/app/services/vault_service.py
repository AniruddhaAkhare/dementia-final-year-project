import uuid
from datetime import datetime, timezone, timedelta
from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.vault import MedicalVaultItem, VaultShareGrant, PatientDocumentChunk
from app.schemas.vault import VaultItemCreateMetadata
from app.storage.base import get_storage_provider
from app.integrations.embeddings.base import EmbeddingProvider

class VaultService:
    @staticmethod
    async def upload_vault_item(
        patient_id: str,
        file_bytes: bytes,
        filename: str,
        meta: VaultItemCreateMetadata,
        db: AsyncSession
    ) -> MedicalVaultItem:
        storage = get_storage_provider()
        rel_path = storage.save_file(file_bytes, filename, subfolder=f"vault/{patient_id}")
        
        file_type = filename.split(".")[-1].upper() if "." in filename else "UNKNOWN"
        item = MedicalVaultItem(
            id=str(uuid.uuid4()),
            patient_id=patient_id,
            category=meta.category,
            name=meta.name,
            description=meta.description,
            document_date=meta.document_date or datetime.now(timezone.utc).strftime("%Y-%m-%d"),
            doctor_name=meta.doctor_name,
            hospital_name=meta.hospital_name,
            tags_json=meta.tags or [],
            file_type=file_type,
            file_size_bytes=len(file_bytes),
            storage_path=rel_path
        )
        db.add(item)
        await db.flush()

        # Chunk & Embed text content for private patient RAG
        text_content = meta.description or f"{meta.name} ({meta.category})"
        emb_provider = EmbeddingProvider()
        vec = emb_provider.embed_text(text_content)
        chunk = PatientDocumentChunk(
            id=str(uuid.uuid4()),
            vault_item_id=item.id,
            chunk_index=0,
            content=text_content,
            embedding_json=vec,
            token_count=len(text_content.split())
        )
        db.add(chunk)

        await db.commit()
        await db.refresh(item)
        return item

    @staticmethod
    async def list_patient_vault(
        patient_id: str,
        category: Optional[str],
        search: Optional[str],
        db: AsyncSession
    ) -> List[MedicalVaultItem]:
        query = select(MedicalVaultItem).where(MedicalVaultItem.patient_id == patient_id, MedicalVaultItem.deleted_at == None)
        if category:
            query = query.where(MedicalVaultItem.category == category)
        res = await db.execute(query)
        items = list(res.scalars().all())
        
        if search:
            s = search.lower()
            items = [item for item in items if s in item.name.lower() or (item.description and s in item.description.lower())]
        return items

    @staticmethod
    async def share_vault_item(
        vault_item_id: str,
        grantee_user_id: str,
        granted_by_user_id: str,
        expires_at_days: int,
        db: AsyncSession
    ) -> VaultShareGrant:
        grant = VaultShareGrant(
            id=str(uuid.uuid4()),
            vault_item_id=vault_item_id,
            grantee_user_id=grantee_user_id,
            granted_by_user_id=granted_by_user_id,
            expires_at=datetime.now(timezone.utc) + timedelta(days=expires_at_days)
        )
        db.add(grant)
        await db.commit()
        await db.refresh(grant)
        return grant
