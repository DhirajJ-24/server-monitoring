from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel

from app.core.security import check_admin, create_token, require_user

router = APIRouter(prefix="/api/auth")


class LoginIn(BaseModel):
    username: str
    password: str


class LoginOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    username: str
    expires_at: datetime


@router.post("/login", response_model=LoginOut)
def login(body: LoginIn):
    if not check_admin(body.username, body.password):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Wrong username or password")
    token, expires = create_token(body.username)
    return LoginOut(access_token=token, username=body.username, expires_at=expires)


@router.get("/me")
def me(username: str = Depends(require_user)):
    """Lets the dashboard check that its saved token is still valid."""
    return {"username": username}
