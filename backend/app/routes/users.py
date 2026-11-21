from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.database.base import BaseRepository
from app.database.factory import get_repository
from app.security.permissions import require_roles

router = APIRouter(prefix="/users", tags=["users"])


class RoleUpdate(BaseModel):
    role: Literal["INDIVIDUAL", "GVMC_AUTHORITY", "ADMIN"]


@router.patch("/{user_id}/role")
async def change_role(user_id: int, body: RoleUpdate,
                      admin: dict = Depends(require_roles("ADMIN")),
                      repo: BaseRepository = Depends(get_repository)):
    if user_id == admin["id"]:
        raise HTTPException(400, "Admins cannot change their own role")
    try:
        await repo.set_user_role(user_id, body.role, admin["id"])
    except LookupError:
        raise HTTPException(404, "User not found")
    return {"id": user_id, "role": body.role}