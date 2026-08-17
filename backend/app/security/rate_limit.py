import time
from typing import Dict, Tuple
from app.core.exceptions import RateLimitExceededError
from app.config import settings

# In-memory token bucket rate limiter for single process
_request_counts: Dict[str, Tuple[int, float]] = {}

def check_rate_limit(key: str, max_requests: int = settings.RATE_LIMIT_DEFAULT_PER_MINUTE, window_seconds: int = 60):
    now = time.time()
    count, start_time = _request_counts.get(key, (0, now))
    
    if now - start_time > window_seconds:
        _request_counts[key] = (1, now)
        return
    
    if count >= max_requests:
        raise RateLimitExceededError()
    
    _request_counts[key] = (count + 1, start_time)
