from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Index
from sqlalchemy.orm import Mapped, mapped_column

from app.db.session import Base


class Alert(Base):
    """One problem on one server, from when it started until it resolved.

    kind:   cpu | memory | disk | service | offline
    target: the disk mount or service name ("" for cpu/memory/offline)
    """
    __tablename__ = "alerts"

    id: Mapped[int] = mapped_column(primary_key=True)
    server_id: Mapped[str] = mapped_column(ForeignKey("servers.id"), index=True)
    kind: Mapped[str]
    target: Mapped[str] = mapped_column(default="")
    message: Mapped[str]
    value: Mapped[float | None]          # latest measured value (%, or minutes for offline)
    threshold: Mapped[float | None]
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), index=True)

    __table_args__ = (
        # At most one OPEN alert per server + kind + target.
        Index("uq_open_alert", "server_id", "kind", "target", unique=True,
              postgresql_where=resolved_at.is_(None)),
    )
