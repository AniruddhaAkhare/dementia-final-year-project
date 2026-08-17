"""
Password hashing and verification utilities.

Uses the maintained `bcrypt` package directly instead of Passlib's
bcrypt wrapper.

Important:
- bcrypt has a maximum input length of 72 bytes.
- Passwords are validated before hashing.
- Passwords are NOT silently truncated.
"""

import bcrypt


BCRYPT_MAX_PASSWORD_BYTES = 72


def _validate_password(password: str) -> bytes:
    """Validate and UTF-8 encode a password for bcrypt."""

    if not isinstance(password, str):
        raise TypeError("Password must be a string.")

    if not password:
        raise ValueError("Password cannot be empty.")

    password_bytes = password.encode("utf-8")

    if len(password_bytes) > BCRYPT_MAX_PASSWORD_BYTES:
        raise ValueError(
            "Password is too long. "
            "Please use a password of 72 UTF-8 bytes or fewer."
        )

    return password_bytes


def hash_password(password: str) -> str:
    """Hash a password using bcrypt."""

    password_bytes = _validate_password(password)

    salt = bcrypt.gensalt()
    password_hash = bcrypt.hashpw(password_bytes, salt)

    return password_hash.decode("utf-8")


def verify_password(
    plain_password: str,
    hashed_password: str,
) -> bool:
    """Verify a plaintext password against a bcrypt hash."""

    try:
        password_bytes = _validate_password(plain_password)

        if isinstance(hashed_password, str):
            hashed_bytes = hashed_password.encode("utf-8")
        elif isinstance(hashed_password, bytes):
            hashed_bytes = hashed_password
        else:
            return False

        return bcrypt.checkpw(password_bytes, hashed_bytes)

    except (ValueError, TypeError):
        return False