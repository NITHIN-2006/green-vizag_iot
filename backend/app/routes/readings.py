import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.aqi_engine import verify_reading
from app.auth import require_api_key
from app.database.base import BaseRepository
from app.database.factory import get_repository
from app.models.schemas import (
    PaginatedReadings,
    ReadingCreated,
    ReadingOut,
    SensorReadingIn,
)

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/readings",
    tags=["readings"],
    dependencies=[Depends(require_api_key)],
)


def _as_utc(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt.astimezone(timezone.utc)


@router.post("", response_model=ReadingCreated, status_code=status.HTTP_201_CREATED)
async def create_reading(
    payload: SensorReadingIn,
    repo: BaseRepository = Depends(get_repository),
) -> ReadingCreated:
    check = verify_reading(
        pm2_5=payload.pm2_5,
        pm10=payload.pm10,
        device_sub_index_pm25=payload.sub_index_pm25,
        device_sub_index_pm10=payload.sub_index_pm10,
        device_aqi=payload.aqi,
    )
    if not check.matches_device:
        logger.warning(
            "AQI mismatch from %s: device=%s server=%s",
            payload.device_id, payload.aqi, check.aqi,
        )

    received_at = datetime.now(timezone.utc)
    record = payload.model_dump()
    record.update(
        received_at=received_at,
        server_aqi=check.aqi,
        server_dominant_pollutant=check.dominant_pollutant,
        aqi_verified=check.matches_device,
    )

    try:
        reading_id = await repo.insert_reading(record)
    except Exception:
        logger.exception("Failed to store reading from %s", payload.device_id)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database unavailable",
        )

    return ReadingCreated(
        id=reading_id,
        received_at=received_at,
        server_aqi=check.aqi,
        aqi_verified=check.matches_device,
    )


@router.get("", response_model=PaginatedReadings)
async def list_readings(
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0),
    device_id: str | None = Query(None, min_length=3, max_length=64),
    since: datetime | None = Query(None, description="ISO-8601; naive = UTC"),
    until: datetime | None = Query(None, description="ISO-8601; naive = UTC"),
    repo: BaseRepository = Depends(get_repository),
) -> PaginatedReadings:
    since, until = _as_utc(since), _as_utc(until)
    if since and until and since > until:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="'since' must be earlier than 'until'",
        )

    try:
        items, total = await repo.list_readings(
            limit=limit, offset=offset, device_id=device_id, since=since, until=until
        )
    except Exception:
        logger.exception("Failed to query readings")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database unavailable",
        )

    return PaginatedReadings(
        items=[ReadingOut.model_validate(i) for i in items],
        total=total,
        limit=limit,
        offset=offset,
    )