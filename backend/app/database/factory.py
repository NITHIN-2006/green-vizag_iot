from fastapi import Request

from app.config import Settings
from app.database.base import BaseRepository


def create_repository(settings: Settings) -> BaseRepository:
    # Lazy imports so the unused driver is never loaded.
    if settings.database_mode == "mongodb":
        from app.database.mongo_repo import MongoRepository

        return MongoRepository(uri=settings.mongodb_uri, db_name=settings.mongodb_db_name)

    if settings.database_mode == "postgresql":
        from app.database.postgres_repo import PostgresRepository

        return PostgresRepository(dsn=settings.postgres_dsn)

    raise ValueError(f"Unsupported DATABASE_MODE: {settings.database_mode}")


def get_repository(request: Request) -> BaseRepository:
    return request.app.state.repo