import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import satellite
from app.config import get_settings
from app.database.factory import create_repository
from app.routes import devices, health, readings
from app.routes import auth, authority, devices, health, readings, satellite, users
@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    logging.basicConfig(
        level=settings.log_level.upper(),
        format="%(asctime)s %(levelname)s %(name)s: %(message)s",
    )
    repo = create_repository(settings)
    await repo.connect()
    app.state.repo = repo
    logging.getLogger(__name__).info("Started in %s mode", repo.mode)
    try:
        yield
    finally:
        await repo.disconnect()


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        lifespan=lifespan,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_methods=["GET", "POST"],
        allow_headers=["X-API-Key", "Content-Type"],
    )
    app.include_router(health.router, prefix="/api")
    app.include_router(readings.router, prefix="/api")
    app.include_router(devices.router, prefix="/api")
    app.include_router(satellite.router,prefix="/api")
    app.include_router(auth.router, prefix="/api")
    app.include_router(authority.router, prefix="/api")
    app.include_router(users.router, prefix="/api")
    return app


app = create_app()