from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.api import health, metrics, servers
from app.db.session import Base, engine
from app.models import metric  # noqa: F401  (import registers the tables on Base)


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)   # creates missing tables; never drops/alters
    yield


app = FastAPI(title="Server Monitoring API", lifespan=lifespan)
app.include_router(health.router)
app.include_router(metrics.router)
app.include_router(servers.router)
