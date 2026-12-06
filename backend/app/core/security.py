"""Login tokens for the dashboard and the API key check for agents."""
import hmac
from datetime import datetime, timedelta, timezone

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import APIKeyHeader, HTTPAuthorizationCredentials, HTTPBearer

from app.core import config

ALGORITHM = "HS256"

# auto_error=False: we raise our own 401 with a clear message instead of FastAPI's 403.
bearer = HTTPBearer(auto_error=False)
api_key_header = APIKeyHeader(name="X-API-Key", auto_error=False)


def _same(a: str, b: str) -> bool:
    """Constant-time comparison, so response timing doesn't leak how much of a secret matched."""
    return hmac.compare_digest(a.encode(), b.encode())


def check_admin(username: str, password: str) -> bool:
    # Compare both, always, so a wrong username takes as long as a wrong password.
    user_ok = _same(username, config.ADMIN_USERNAME)
    password_ok = _same(password, config.ADMIN_PASSWORD)
    return user_ok and password_ok


def create_token(username: str) -> tuple[str, datetime]:
    expires = datetime.now(timezone.utc) + timedelta(hours=config.TOKEN_HOURS)
    token = jwt.encode({"sub": username, "exp": expires}, config.JWT_SECRET, algorithm=ALGORITHM)
    return token, expires


def _unauthorized(detail: str) -> HTTPException:
    return HTTPException(status.HTTP_401_UNAUTHORIZED, detail, headers={"WWW-Authenticate": "Bearer"})


def require_user(creds: HTTPAuthorizationCredentials | None = Depends(bearer)) -> str:
    """Dependency for dashboard endpoints: a valid, unexpired login token. Returns the username."""
    if creds is None:
        raise _unauthorized("Not logged in")
    try:
        claims = jwt.decode(creds.credentials, config.JWT_SECRET, algorithms=[ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise _unauthorized("Session expired, please log in again")
    except jwt.InvalidTokenError:
        raise _unauthorized("Invalid token")
    return claims["sub"]


def require_agent_key(key: str | None = Depends(api_key_header)) -> None:
    """Dependency for POST /api/metrics: the shared agent API key."""
    if key is None or not _same(key, config.AGENT_API_KEY):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Missing or wrong X-API-Key")
