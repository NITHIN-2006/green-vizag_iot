from abc import ABC, abstractmethod
from datetime import datetime
from typing import Any

Reading = dict[str, Any]
Device = dict[str, Any]


class BaseRepository(ABC):
    """Common interface. Both backends return identical dict shapes:

    reading -> SensorReadingIn fields + id, received_at, server_aqi,
               server_dominant_pollutant, aqi_verified
    device  -> device_id, location{name,latitude,longitude}, simulation,
               first_seen, last_seen, reading_count
    """

    mode: str

    @abstractmethod
    async def connect(self) -> None: ...

    @abstractmethod
    async def disconnect(self) -> None: ...

    @abstractmethod
    async def ping(self) -> bool: ...

    @abstractmethod
    async def insert_reading(self, reading: Reading) -> str:
        """Stores the reading, upserts its device, returns the new reading id."""

    @abstractmethod
    async def list_readings(
        self,
        *,
        limit: int,
        offset: int,
        device_id: str | None = None,
        since: datetime | None = None,
        until: datetime | None = None,
    ) -> tuple[list[Reading], int]:
        """Newest first. Returns (page, total matching count)."""

    @abstractmethod
    async def list_devices(self) -> list[Device]: ...
    async def save_observation(self, obs: dict) -> int:
        raise NotImplementedError("Satellite storage is PostgreSQL-only for now")

    async def create_alert(self, observation_id: int, area_name: str, result: dict) -> int | None:
        raise NotImplementedError("Satellite storage is PostgreSQL-only for now")
    async def get_user_by_email(self, email: str) -> dict | None:
        raise NotImplementedError
    async def get_user_by_id(self, user_id: int) -> dict | None:
        raise NotImplementedError
    async def create_user(self, email, password_hash, full_name, role, area_name) -> int:
        raise NotImplementedError
    async def touch_login(self, user_id: int) -> None:
        raise NotImplementedError
    async def list_alerts(self, status, limit, offset):
        raise NotImplementedError
    async def get_alert(self, alert_id):
        raise NotImplementedError
    async def update_alert_status(self, alert_id, new_status, actor, note, transitions):
        raise NotImplementedError
    async def set_user_role(self, user_id, role, actor_id):
        raise NotImplementedError