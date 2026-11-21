from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field, model_validator

from app.database.base import BaseRepository
from app.database.factory import get_repository
from app.security.permissions import get_current_user, require_roles

router = APIRouter(
    prefix="/authority",
    tags=["authority"],
    dependencies=[Depends(require_roles("GVMC_AUTHORITY", "ADMIN"))],
)

TRANSITIONS = {
    "open": ("acknowledged", "inspection_required", "false_positive"),
    "acknowledged": ("inspection_required", "verified", "false_positive"),
    "inspection_required": ("verified", "false_positive"),
    "verified": ("closed",),
    "false_positive": ("closed",),
    "closed": (),
}
Status = Literal["open", "acknowledged", "inspection_required", "verified", "false_positive", "closed"]


class AlertUpdate(BaseModel):
    status: Status
    note: str | None = Field(default=None, max_length=1000)

    @model_validator(mode="after")
    def _note_required(self):
        if self.status in ("verified", "false_positive") and not (self.note and self.note.strip()):
            raise ValueError("A note is required when verifying or rejecting an alert")
        return self


@router.get("/alerts")
async def list_alerts(
    status: Status | None = None,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    repo: BaseRepository = Depends(get_repository),
):
    items, total = await repo.list_alerts(status, limit, offset)
    return {"items": items, "total": total, "limit": limit, "offset": offset}


@router.get("/alerts/{alert_id}")
async def get_alert(alert_id: int, repo: BaseRepository = Depends(get_repository)):
    alert = await repo.get_alert(alert_id)
    if not alert:
        raise HTTPException(404, "Alert not found")
    return alert


@router.patch("/alerts/{alert_id}")
async def update_alert(alert_id: int, body: AlertUpdate,
                       user: dict = Depends(get_current_user),
                       repo: BaseRepository = Depends(get_repository)):
    try:
        await repo.update_alert_status(alert_id, body.status, user["email"], body.note, TRANSITIONS)
    except LookupError:
        raise HTTPException(404, "Alert not found")
    except ValueError as e:
        raise HTTPException(409, str(e))
    return await repo.get_alert(alert_id)