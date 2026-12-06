from typing import Literal

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import require_user
from app.db.session import get_db
from app.models.alert import Alert
from app.schemas.metrics import AlertOut

# Every endpoint here needs a dashboard login.
router = APIRouter(prefix="/api/alerts", dependencies=[Depends(require_user)])


@router.get("", response_model=list[AlertOut])
def list_alerts(status: Literal["open", "resolved", "all"] = "open",
                server_id: str | None = None,
                limit: int = Query(100, ge=1, le=1000),
                db: Session = Depends(get_db)):
    """Open alerts newest first; resolved ones by most recently resolved."""
    query = select(Alert)
    if status == "open":
        query = query.where(Alert.resolved_at.is_(None)).order_by(Alert.started_at.desc())
    elif status == "resolved":
        query = query.where(Alert.resolved_at.is_not(None)).order_by(Alert.resolved_at.desc())
    else:
        query = query.order_by(Alert.started_at.desc())
    if server_id is not None:
        query = query.where(Alert.server_id == server_id)
    return db.scalars(query.limit(limit)).all()
