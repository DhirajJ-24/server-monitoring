from fastapi import APIRouter

router = APIRouter()


@router.get("/health")
def health():
    """Liveness check: the API process is up."""
    return {"status": "ok"}
