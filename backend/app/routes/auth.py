import time
from collections import defaultdict

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy.exc import IntegrityError

from app.areas import AREAS
from app.config import get_settings
from app.database.base import BaseRepository
from app.database.factory import get_repository
from app.security.password import DUMMY_HASH, hash_password, verify_password
from app.security.permissions import get_current_user
from app.security.tokens import create_access_token

router = APIRouter(prefix="/auth", tags=["auth"])

EMAIL = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"
_FAILS: dict[str, list[float]] = defaultdict(list)   # in-memory, single process
WINDOW_S, MAX_FAILS = 900, 5


def _check_rate(key: str) -> None:
    now = time.time()
    _FAILS[key] = [t for t in _FAILS[key] if now - t < WINDOW_S]
    if len(_FAILS[key]) >= MAX_FAILS:
        raise HTTPException(429, "Too many failed attempts. Try again later.")


class RegisterRequest(BaseModel):
    email: str = Field(pattern=EMAIL, max_length=254)
    password: str = Field(min_length=10, max_length=128)
    full_name: str = Field(min_length=1, max_length=128)
    area_name: str


class LoginRequest(BaseModel):
    email: str = Field(pattern=EMAIL, max_length=254)
    password: str = Field(min_length=1, max_length=128)


@router.post("/register", status_code=201)
async def register(req: RegisterRequest, repo: BaseRepository = Depends(get_repository)):
    if req.area_name not in AREAS:
        raise HTTPException(422, "Unknown monitoring area")
    try:   # role is hardcoded: nobody can self-register as authority or admin
        uid = await repo.create_user(req.email, hash_password(req.password),
                                     req.full_name, "INDIVIDUAL", req.area_name)
    except IntegrityError:
        raise HTTPException(409, "Email already registered")
    return {"id": uid, "email": req.email, "role": "INDIVIDUAL", "area_name": req.area_name}


@router.post("/login")
async def login(req: LoginRequest, request: Request,
                repo: BaseRepository = Depends(get_repository)):
    key = f"{request.client.host}:{req.email.lower()}"
    _check_rate(key)
    user = await repo.get_user_by_email(req.email)
    ok = verify_password(user["password_hash"] if user else DUMMY_HASH, req.password)
    if not (user and ok and user["is_active"]):
        _FAILS[key].append(time.time())
        raise HTTPException(401, "Invalid credentials")
    _FAILS.pop(key, None)
    await repo.touch_login(user["id"])
    return {"access_token": create_access_token(user["id"], user["role"]),
            "token_type": "bearer",
            "expires_in_minutes": get_settings().access_token_minutes}


@router.get("/me")
async def me(user: dict = Depends(get_current_user)):
    return {k: user[k] for k in ("id", "email", "full_name", "role", "area_name", "is_active")}