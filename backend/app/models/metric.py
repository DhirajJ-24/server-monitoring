from datetime import datetime

from sqlalchemy import DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.db.session import Base


class Server(Base):
    __tablename__ = "servers"

    id: Mapped[str] = mapped_column(primary_key=True)      # hostname sent by the agent
    os: Mapped[str]
    first_seen: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    last_seen: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class Metric(Base):
    __tablename__ = "metrics"

    id: Mapped[int] = mapped_column(primary_key=True)
    server_id: Mapped[str] = mapped_column(ForeignKey("servers.id"), index=True)
    timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True))

    cpu_cores: Mapped[int]
    cpu_percent: Mapped[float]
    load_1: Mapped[float]
    load_5: Mapped[float]
    load_15: Mapped[float]

    mem_total_mb: Mapped[int]
    mem_used_mb: Mapped[int]
    mem_percent: Mapped[float]

    uptime_seconds: Mapped[int]
    disks: Mapped[list] = mapped_column(JSONB)
    services: Mapped[dict] = mapped_column(JSONB)
