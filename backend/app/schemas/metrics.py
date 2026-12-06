from datetime import datetime

from pydantic import BaseModel, ConfigDict


class CPU(BaseModel):
    cores: int
    usage_percent: float
    load_average: tuple[float, float, float]     # [1 min, 5 min, 15 min]


class Memory(BaseModel):
    total_mb: int
    used_mb: int
    usage_percent: float


class Disk(BaseModel):
    mount: str
    fstype: str
    usage_percent: float


class MetricsPayload(BaseModel):
    """One report from agent.py. Must match build_payload() in agent/agent.py."""
    server_id: str
    timestamp: datetime
    os: str
    cpu: CPU
    memory: Memory
    disks: list[Disk]               # stored as a JSON column
    uptime_seconds: int
    services: dict[str, str]        # {"cron": "active"} → also a JSON column


# ---------- Responses of the GET endpoints ----------

class ServerOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)   # read from SQLAlchemy objects
    id: str
    os: str
    first_seen: datetime
    last_seen: datetime


class MetricOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    timestamp: datetime
    cpu_cores: int
    cpu_percent: float
    load_1: float
    load_5: float
    load_15: float
    mem_total_mb: int
    mem_used_mb: int
    mem_percent: float
    uptime_seconds: int
    disks: list[dict]
    services: dict[str, str]


class AlertOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    server_id: str
    kind: str                 # cpu | memory | disk | service | offline
    target: str               # disk mount or service name, "" otherwise
    message: str
    value: float | None
    threshold: float | None
    started_at: datetime
    updated_at: datetime
    resolved_at: datetime | None
