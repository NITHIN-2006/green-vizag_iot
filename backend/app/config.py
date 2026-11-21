from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_BACKEND_DIR = Path(__file__).resolve().parents[1]
_ROOT_DIR = _BACKEND_DIR.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(_ROOT_DIR / ".env", _BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "GreenVizag API"
    app_version: str = "1.0.0"
    log_level: str = "INFO"

    api_key: str = Field(min_length=16)
    jwt_secret: str = Field(min_length=32)
    jwt_algorithm: str = "HS256"
    access_token_minutes: int = 60
    database_mode: Literal["mongodb", "postgresql"] = "postgresql"

    mongodb_uri: str | None = None
    mongodb_db_name: str = "greenvizag"
    postgres_dsn: str | None = None

    cors_origins: str = "http://localhost:5173"

    @field_validator("database_mode", mode="before")
    @classmethod
    def _normalize_mode(cls, v: str) -> str:
        return v.strip().lower() if isinstance(v, str) else v

    @model_validator(mode="after")
    def _require_active_db_settings(self) -> "Settings":
        if self.database_mode == "mongodb" and not self.mongodb_uri:
            raise ValueError("MONGODB_URI is required when DATABASE_MODE=mongodb")
        if self.database_mode == "postgresql" and not self.postgres_dsn:
            raise ValueError("POSTGRES_DSN is required when DATABASE_MODE=postgresql")
        return self

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()