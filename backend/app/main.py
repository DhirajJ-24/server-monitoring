import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.api import alerts, auth, health, metrics, servers
from app.core import config
from app.db.session import Base, SessionLocal, engine
from app.models import alert, metric  # noqa: F401  (import registers the tables on Base)
from app.services.alerts import check_offline

log = logging.getLogger("uvicorn.error")


def _check_offline_once():
    with SessionLocal() as db:
        check_offline(db)


async def offline_checker():
    """Every OFFLINE_CHECK_SECONDS, open alerts for servers that stopped reporting."""
    while True:
        try:
            await asyncio.to_thread(_check_offline_once)   # DB code is blocking; keep it off the event loop
        except Exception:
            log.exception("Offline check failed; retrying next round")
        await asyncio.sleep(config.OFFLINE_CHECK_SECONDS)


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)   # creates missing tables; never drops/alters
    task = asyncio.create_task(offline_checker())
    yield
    task.cancel()


app = FastAPI(title="Server Monitoring API", lifespan=lifespan)
app.include_router(health.router)
app.include_router(auth.router)
app.include_router(metrics.router)
app.include_router(servers.router)
app.include_router(alerts.router)
