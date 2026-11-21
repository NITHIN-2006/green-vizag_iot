from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Response, status

from app.config import Settings, get_settings
from app.database.base import BaseRepository
from app.database.factory import get_repository
from app.models.schemas import HealthOut

router = APIRouter(prefix="/health", tags=["health"])


@router.get("", response_model=HealthOut)
async def health(
    response: Response,
    repo: BaseRepository = Depends(get_repository),
    settings: Settings = Depends(get_settings),
) -> HealthOut:
    connected = await repo.ping()
    if not connected:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return HealthOut(
        status="ok" if connected else "degraded",
        database_mode=repo.mode,
        database_connected=connected,
        version=settings.app_version,
        timestamp=datetime.now(timezone.utc),
    )