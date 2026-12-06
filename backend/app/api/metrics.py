from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.security import require_agent_key
from app.db.session import get_db
from app.schemas.metrics import MetricsPayload
from app.services.metrics import save_metrics

# Agents only: they authenticate with the X-API-Key header.
router = APIRouter(prefix="/api", dependencies=[Depends(require_agent_key)])


@router.post("/metrics", status_code=201)
def receive_metrics(payload: MetricsPayload, db: Session = Depends(get_db)):
    metric = save_metrics(db, payload)
    return {"status": "received", "server_id": payload.server_id, "metric_id": metric.id}
