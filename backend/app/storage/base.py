import os
import uuid
from abc import ABC, abstractmethod
from typing import Tuple
from app.config import settings
from app.core.exceptions import StorageError

class FileStorage(ABC):
    @abstractmethod
    def save_file(self, file_bytes: bytes, filename: str, subfolder: str = "") -> str:
        pass

    @abstractmethod
    def get_file(self, relative_path: str) -> bytes:
        pass

    @abstractmethod
    def generate_url(self, relative_path: str) -> str:
        pass

class LocalDiskStorage(FileStorage):
    def __init__(self):
        self.root = os.path.abspath(settings.LOCAL_STORAGE_ROOT)
        os.makedirs(self.root, exist_ok=True)

    def save_file(self, file_bytes: bytes, filename: str, subfolder: str = "") -> str:
        ext = os.path.splitext(filename)[1]
        unique_filename = f"{uuid.uuid4().hex}{ext}"
        target_dir = os.path.join(self.root, subfolder)
        os.makedirs(target_dir, exist_ok=True)
        
        full_path = os.path.join(target_dir, unique_filename)
        with open(full_path, "wb") as f:
            f.write(file_bytes)
        
        rel_path = os.path.relpath(full_path, self.root).replace("\\", "/")
        return rel_path

    def get_file(self, relative_path: str) -> bytes:
        full_path = os.path.join(self.root, relative_path)
        if not os.path.exists(full_path):
            raise StorageError(f"File not found: {relative_path}")
        with open(full_path, "rb") as f:
            return f.read()

    def generate_url(self, relative_path: str) -> str:
        return f"/api/v1/documents/file?path={relative_path}"

def get_storage_provider() -> FileStorage:
    return LocalDiskStorage()
