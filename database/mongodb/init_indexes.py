"""Creates indexes on MongoDB Atlas. Idempotent; safe to re-run.

Usage (from repo root):
    python database/mongodb/init_indexes.py
"""
import os
import sys
from pathlib import Path

from dotenv import load_dotenv
from pymongo import ASCENDING, DESCENDING, MongoClient

ROOT = Path(__file__).resolve().parents[2]
load_dotenv(ROOT / ".env")


def main() -> int:
    uri = os.getenv("MONGODB_URI")
    db_name = os.getenv("MONGODB_DB_NAME", "greenvizag")
    if not uri:
        print("MONGODB_URI is not set", file=sys.stderr)
        return 1

    client = MongoClient(uri, serverSelectionTimeoutMS=5000, tz_aware=True)
    try:
        client.admin.command("ping")
        db = client[db_name]

        db.sensor_readings.create_index(
            [("device_id", ASCENDING), ("timestamp", DESCENDING)],
            name="idx_device_timestamp",
        )
        db.sensor_readings.create_index(
            [("timestamp", DESCENDING)],
            name="idx_timestamp",
        )
        db.devices.create_index(
            [("last_seen", DESCENDING)],
            name="idx_last_seen",
        )

        for coll in ("sensor_readings", "devices"):
            names = [ix["name"] for ix in db[coll].list_indexes()]
            print(f"{db_name}.{coll}: {names}")
    finally:
        client.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())