import hashlib
from typing import List

class EmbeddingProvider:
    """Deterministic vector embedding provider."""
    def embed_text(self, text: str, dim: int = 768) -> List[float]:
        # Hash text deterministically into float vector normalized between -1.0 and 1.0
        hash_digest = hashlib.sha256(text.encode("utf-8")).digest()
        vec = []
        for i in range(dim):
            byte_val = hash_digest[i % len(hash_digest)]
            val = (byte_val / 255.0) * 2.0 - 1.0
            vec.append(round(val, 6))
        return vec
