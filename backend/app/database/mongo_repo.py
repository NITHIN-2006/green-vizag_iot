import logging
from datetime import datetime
from typing import Any

from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase

from app.database.base import BaseRepository, Device, Reading

logger = logging.getLogger(__name__)


class MongoRepository(BaseRepository):
    mode = "mongodb"

    def __init__(self, uri: str, db_name: str) -> None:
        self._uri = uri
        self._db_name = db_name
        self._client: AsyncIOMotorClient | None = None
        self._db: AsyncIOMotorDatabase | None = None

    async def connect(self) -> None:
        self._client = AsyncIOMotorClient(
            self._uri,
            tz_aware=True,
            serverSelectionTimeoutMS=5000,
            appname="greenvizag",
        )
        self._db = self._client[self._db_name]
        await self._client.admin.command("ping")  # fail fast at startup
        logger.info("Connected to MongoDB database '%s'", self._db_name)

    async def disconnect(self) -> None:
        if self._client is not None:
            self._client.close()
            self._client = None
            self._db = None

    async def ping(self) -> bool:
        try:
            await self._client.admin.command("ping")
            return True
        except Exception:
            logger.exception("MongoDB ping failed")
            return False

    async def insert_reading(self, reading: Reading) -> str:
        result = await self._db.sensor_readings.insert_one(dict(reading))
        await self._db.devices.update_one(
            {"_id": reading["device_id"]},
            {
                "$set": {
                    "location": reading["location"],
                    "simulation": reading["simulation"],
                    "last_seen": reading["received_at"],
                },
                "$setOnInsert": {"first_seen": reading["received_at"]},
                "$inc": {"reading_count": 1},
            },
            upsert=True,
        )
        return str(result.inserted_id)

    async def list_readings(
        self,
        *,
        limit: int,
        offset: int,
        device_id: str | None = None,
        since: datetime | None = None,
        until: datetime | None = None,
    ) -> tuple[list[Reading], int]:
        query: dict[str, Any] = {}
        if device_id:
            query["device_id"] = device_id
        if since or until:
            query["timestamp"] = {}
            if since:
                query["timestamp"]["$gte"] = since
            if until:
                query["timestamp"]["$lte"] = until

        coll = self._db.sensor_readings
        total = await coll.count_documents(query)
        cursor = (
            coll.find(query)
            .sort([("timestamp", -1), ("_id", -1)])
            .skip(offset)
            .limit(limit)
        )
        docs = await cursor.to_list(length=limit)
        for doc in docs:
            doc["id"] = str(doc.pop("_id"))
        return docs, total

    async def list_devices(self) -> list[Device]:
        docs = await self._db.devices.find().sort("last_seen", -1).to_list(length=None)
        for doc in docs:
            doc["device_id"] = doc.pop("_id")
        return docs