from sqlalchemy.orm import Session

from app.models.metric import Metric, Server
from app.schemas.metrics import MetricsPayload
from app.services.alerts import evaluate_report


def save_metrics(db: Session, payload: MetricsPayload) -> Metric:
    """Store one agent report. Creates the server row on its first report."""
    server = db.get(Server, payload.server_id)
    if server is None:
        server = Server(id=payload.server_id, os=payload.os,
                        first_seen=payload.timestamp, last_seen=payload.timestamp)
        db.add(server)
        db.flush()    # send the server INSERT now, so the metric's foreign key finds it
    else:
        server.os = payload.os
        server.last_seen = payload.timestamp

    load_1, load_5, load_15 = payload.cpu.load_average
    metric = Metric(
        server_id=payload.server_id,
        timestamp=payload.timestamp,
        cpu_cores=payload.cpu.cores,
        cpu_percent=payload.cpu.usage_percent,
        load_1=load_1, load_5=load_5, load_15=load_15,
        mem_total_mb=payload.memory.total_mb,
        mem_used_mb=payload.memory.used_mb,
        mem_percent=payload.memory.usage_percent,
        uptime_seconds=payload.uptime_seconds,
        disks=[d.model_dump() for d in payload.disks],   # Pydantic objects → plain dicts for JSONB
        services=payload.services,
    )
    db.add(metric)
    db.flush()                 # so the alert checks below see this report in queries
    evaluate_report(db, metric)
    db.commit()
    return metric
