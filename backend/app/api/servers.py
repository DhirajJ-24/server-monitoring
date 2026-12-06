from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import require_user
from app.db.session import get_db
from app.models.metric import Metric, Server
from app.schemas.metrics import MetricOut, ServerOut

# Every endpoint here needs a dashboard login.
router = APIRouter(prefix="/api/servers", dependencies=[Depends(require_user)])


@router.get("", response_model=list[ServerOut])
def list_servers(db: Session = Depends(get_db)):
    return db.scalars(select(Server).order_by(Server.id)).all()


@router.get("/{server_id}/metrics", response_model=list[MetricOut])
def server_metrics(server_id: str,
                   limit: int = Query(20, ge=1, le=5000),
                   since: datetime | None = Query(None),
                   db: Session = Depends(get_db)):
    """Newest reports first.

    ?limit=N      at most N rows (default 20, max 5000 ≈ 17 days at one report per 5 min)
    ?since=TIME   only reports at or after TIME, ISO 8601 with a timezone,
                  e.g. 2026-12-06T08:00:00Z (used by the dashboard's history charts)
    """
    if db.get(Server, server_id) is None:
        raise HTTPException(status_code=404, detail="Server not found")
    if since is not None and since.tzinfo is None:
        raise HTTPException(status_code=422, detail="since must include a timezone, e.g. ...Z")
    query = select(Metric).where(Metric.server_id == server_id)
    if since is not None:
        query = query.where(Metric.timestamp >= since)
    query = query.order_by(Metric.timestamp.desc()).limit(limit)
    return db.scalars(query).all()
