"""Open, update and resolve alerts.

evaluate_report() runs for every agent report (CPU, memory, disk, services).
check_offline()   runs on a timer, because an offline server sends no reports.
"""
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core import config
from app.models.alert import Alert
from app.models.metric import Metric, Server


@dataclass
class Breach:
    kind: str
    target: str
    message: str
    value: float | None
    threshold: float | None


def _open_alerts(db: Session, server_id: str) -> dict[tuple[str, str], Alert]:
    rows = db.scalars(select(Alert).where(Alert.server_id == server_id, Alert.resolved_at.is_(None)))
    return {(a.kind, a.target): a for a in rows}


def _over_for_n_reports(db: Session, server_id: str, column, threshold: float) -> bool:
    """True if the newest ALERT_CONSECUTIVE_REPORTS reports (including the current one) are all over."""
    n = config.ALERT_CONSECUTIVE_REPORTS
    values = db.scalars(select(column).where(Metric.server_id == server_id)
                        .order_by(Metric.timestamp.desc()).limit(n)).all()
    return len(values) == n and all(v > threshold for v in values)


def _breaches(db: Session, metric: Metric, open_now: dict[tuple[str, str], Alert]) -> list[Breach]:
    found: list[Breach] = []

    # CPU and memory: need N reports in a row to OPEN; one report over keeps an open alert open.
    for kind, label, column, value, threshold in (
        ("cpu", "CPU", Metric.cpu_percent, metric.cpu_percent, config.ALERT_CPU_PERCENT),
        ("memory", "Memory", Metric.mem_percent, metric.mem_percent, config.ALERT_MEMORY_PERCENT),
    ):
        if value > threshold and ((kind, "") in open_now or
                                  _over_for_n_reports(db, metric.server_id, column, threshold)):
            found.append(Breach(kind, "", f"{label} usage {value:.1f}% (over {threshold:g}%)", value, threshold))

    for disk in metric.disks:
        usage = disk["usage_percent"]
        if usage > config.ALERT_DISK_PERCENT:
            found.append(Breach("disk", disk["mount"],
                                f"Disk {disk['mount']} {usage:.1f}% full (over {config.ALERT_DISK_PERCENT:g}%)",
                                usage, config.ALERT_DISK_PERCENT))

    for name, status in metric.services.items():
        if status != "active":
            found.append(Breach("service", name, f"Service {name} is {status}", None, None))

    return found


def evaluate_report(db: Session, metric: Metric) -> None:
    """Sync alerts with one new report. The caller commits."""
    now = metric.timestamp
    open_now = _open_alerts(db, metric.server_id)
    breaches = _breaches(db, metric, open_now)
    seen = set()

    for b in breaches:
        key = (b.kind, b.target)
        seen.add(key)
        alert = open_now.get(key)
        if alert is None:
            db.add(Alert(server_id=metric.server_id, kind=b.kind, target=b.target, message=b.message,
                         value=b.value, threshold=b.threshold, started_at=now, updated_at=now))
        else:
            alert.message, alert.value, alert.updated_at = b.message, b.value, now

    # Everything else that was open is healthy again — including "offline", since it just reported.
    for key, alert in open_now.items():
        if key not in seen:
            alert.resolved_at = alert.updated_at = now


def check_offline(db: Session, now: datetime | None = None) -> None:
    """Open (or refresh) an 'offline' alert for every server that has gone quiet."""
    now = now or datetime.now(timezone.utc)
    cutoff = now - timedelta(minutes=config.ALERT_OFFLINE_MINUTES)
    for server in db.scalars(select(Server).where(Server.last_seen < cutoff)):
        minutes = (now - server.last_seen).total_seconds() / 60
        message = f"No report for {minutes:.0f} min (limit {config.ALERT_OFFLINE_MINUTES:g} min)"
        alert = _open_alerts(db, server.id).get(("offline", ""))
        if alert is None:
            db.add(Alert(server_id=server.id, kind="offline", target="", message=message,
                         value=minutes, threshold=config.ALERT_OFFLINE_MINUTES,
                         started_at=server.last_seen, updated_at=now))
        else:
            alert.message, alert.value, alert.updated_at = message, minutes, now
    db.commit()
