from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.metric import Metric, Server
from app.schemas.metrics import MetricOut, ServerOut

router = APIRouter(prefix="/api/servers")


@router.get("", response_model=list[ServerOut])
def list_servers(db: Session = Depends(get_db)):
    return db.scalars(select(Server).order_by(Server.id)).all()


@router.get("/{server_id}/metrics", response_model=list[MetricOut])
def server_metrics(server_id: str, limit: int = Query(20, ge=1, le=1000),
                   db: Session = Depends(get_db)):
    """Newest reports first. ?limit=N, default 20, max 1000."""
    if db.get(Server, server_id) is None:
        raise HTTPException(status_code=404, detail="Server not found")
    query = (select(Metric).where(Metric.server_id == server_id)
             .order_by(Metric.timestamp.desc()).limit(limit))
    return db.scalars(query).all()
