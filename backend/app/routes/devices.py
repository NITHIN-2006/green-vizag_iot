import logging

from fastapi import APIRouter, Depends, HTTPException, status

from app.auth import require_api_key
from app.database.base import BaseRepository
from app.database.factory import get_repository
from app.models.schemas import DeviceList, DeviceOut

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/devices",
    tags=["devices"],
    dependencies=[Depends(require_api_key)],
)


@router.get("", response_model=DeviceList)
async def list_devices(repo: BaseRepository = Depends(get_repository)) -> DeviceList:
    try:
        devices = await repo.list_devices()
    except Exception:
        logger.exception("Failed to list devices")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database unavailable",
        )
    items = [DeviceOut.model_validate(d) for d in devices]
    return DeviceList(items=items, total=len(items))