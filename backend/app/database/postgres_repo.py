import logging
from datetime import datetime
from typing import Any, Mapping

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncEngine, create_async_engine
import json
from app.database.base import BaseRepository, Device, Reading

logger = logging.getLogger(__name__)

_UPSERT_DEVICE = text(
    """
    INSERT INTO devices
        (device_id, location_name, latitude, longitude, is_simulation,
         first_seen, last_seen, reading_count)
    VALUES
        (:device_id, :location_name, :latitude, :longitude, :is_simulation,
         :received_at, :received_at, 1)
    ON CONFLICT (device_id) DO UPDATE SET
        location_name = EXCLUDED.location_name,
        latitude      = EXCLUDED.latitude,
        longitude     = EXCLUDED.longitude,
        is_simulation = EXCLUDED.is_simulation,
        last_seen     = GREATEST(devices.last_seen, EXCLUDED.last_seen),
        reading_count = devices.reading_count + 1
    """
)

_INSERT_READING = text(
    """
    INSERT INTO sensor_readings
        (device_id, location_name, latitude, longitude,
         pm1_0, pm2_5, pm10, temperature, humidity, mq135_raw_adc,
         sub_index_pm25, sub_index_pm10, aqi, aqi_category, dominant_pollutant,
         cpcb_official_eligible, cpcb_compliance_note,
         recorded_at, received_at, is_simulation,
         server_aqi, server_dominant_pollutant, aqi_verified)
    VALUES
        (:device_id, :location_name, :latitude, :longitude,
         :pm1_0, :pm2_5, :pm10, :temperature, :humidity, :mq135_raw_adc,
         :sub_index_pm25, :sub_index_pm10, :aqi, :aqi_category, :dominant_pollutant,
         :cpcb_official_eligible, :cpcb_compliance_note,
         :recorded_at, :received_at, :is_simulation,
         :server_aqi, :server_dominant_pollutant, :aqi_verified)
    RETURNING id
    """
)

_SELECT_READING_COLS = """
    id, device_id, location_name, latitude, longitude,
    pm1_0, pm2_5, pm10, temperature, humidity, mq135_raw_adc,
    sub_index_pm25, sub_index_pm10, aqi, aqi_category, dominant_pollutant,
    cpcb_official_eligible, cpcb_compliance_note,
    recorded_at, received_at, is_simulation,
    server_aqi, server_dominant_pollutant, aqi_verified
"""

_USER_COLS = "id, email, password_hash, full_name, role, area_name, is_active, created_at, last_login_at"


def _normalize_dsn(dsn: str) -> str:
    if dsn.startswith("postgresql://"):
        return dsn.replace("postgresql://", "postgresql+asyncpg://", 1)
    if dsn.startswith("postgres://"):
        return dsn.replace("postgres://", "postgresql+asyncpg://", 1)
    return dsn


def _row_to_reading(m: Mapping[str, Any]) -> Reading:
    return {
        "id": str(m["id"]),
        "device_id": m["device_id"],
        "location": {
            "name": m["location_name"],
            "latitude": m["latitude"],
            "longitude": m["longitude"],
        },
        "pm1_0": m["pm1_0"],
        "pm2_5": m["pm2_5"],
        "pm10": m["pm10"],
        "temperature": m["temperature"],
        "humidity": m["humidity"],
        "mq135_raw_adc": m["mq135_raw_adc"],
        "sub_index_pm25": m["sub_index_pm25"],
        "sub_index_pm10": m["sub_index_pm10"],
        "aqi": m["aqi"],
        "aqi_category": m["aqi_category"],
        "dominant_pollutant": m["dominant_pollutant"],
        "cpcb_official_eligible": m["cpcb_official_eligible"],
        "cpcb_compliance_note": m["cpcb_compliance_note"],
        "timestamp": m["recorded_at"],
        "received_at": m["received_at"],
        "simulation": m["is_simulation"],
        "server_aqi": m["server_aqi"],
        "server_dominant_pollutant": m["server_dominant_pollutant"],
        "aqi_verified": m["aqi_verified"],
    }


class PostgresRepository(BaseRepository):
    mode = "postgresql"

    def __init__(self, dsn: str) -> None:
        self._dsn = _normalize_dsn(dsn)
        self._engine: AsyncEngine | None = None

    async def connect(self) -> None:
        self._engine = create_async_engine(
            self._dsn, pool_size=10, max_overflow=10, pool_pre_ping=True
        )
        async with self._engine.connect() as conn:
            exists = (
                await conn.execute(text("SELECT to_regclass('public.sensor_readings')"))
            ).scalar()
        if exists is None:
            raise RuntimeError(
                "Table 'sensor_readings' not found. "
                "Apply database/postgresql/schema.sql first."
            )
        logger.info("Connected to PostgreSQL")

    async def disconnect(self) -> None:
        if self._engine is not None:
            await self._engine.dispose()
            self._engine = None

    async def ping(self) -> bool:
        try:
            async with self._engine.connect() as conn:
                await conn.execute(text("SELECT 1"))
            return True
        except Exception:
            logger.exception("PostgreSQL ping failed")
            return False

    async def insert_reading(self, reading: Reading) -> str:
        loc = reading["location"]
        params = {
            "device_id": reading["device_id"],
            "location_name": loc["name"],
            "latitude": loc["latitude"],
            "longitude": loc["longitude"],
            "pm1_0": reading["pm1_0"],
            "pm2_5": reading["pm2_5"],
            "pm10": reading["pm10"],
            "temperature": reading["temperature"],
            "humidity": reading["humidity"],
            "mq135_raw_adc": reading["mq135_raw_adc"],
            "sub_index_pm25": reading["sub_index_pm25"],
            "sub_index_pm10": reading["sub_index_pm10"],
            "aqi": reading["aqi"],
            "aqi_category": reading["aqi_category"],
            "dominant_pollutant": reading["dominant_pollutant"],
            "cpcb_official_eligible": reading["cpcb_official_eligible"],
            "cpcb_compliance_note": reading["cpcb_compliance_note"],
            "recorded_at": reading["timestamp"],
            "received_at": reading["received_at"],
            "is_simulation": reading["simulation"],
            "server_aqi": reading["server_aqi"],
            "server_dominant_pollutant": reading["server_dominant_pollutant"],
            "aqi_verified": reading["aqi_verified"],
        }
        async with self._engine.begin() as conn:  # one transaction
            await conn.execute(_UPSERT_DEVICE, params)
            result = await conn.execute(_INSERT_READING, params)
            return str(result.scalar_one())

    async def list_readings(
        self,
        *,
        limit: int,
        offset: int,
        device_id: str | None = None,
        since: datetime | None = None,
        until: datetime | None = None,
    ) -> tuple[list[Reading], int]:
        clauses: list[str] = []
        params: dict[str, Any] = {}
        if device_id:
            clauses.append("device_id = :device_id")
            params["device_id"] = device_id
        if since:
            clauses.append("recorded_at >= :since")
            params["since"] = since
        if until:
            clauses.append("recorded_at <= :until")
            params["until"] = until
        where = f"WHERE {' AND '.join(clauses)}" if clauses else ""

        count_sql = text(f"SELECT COUNT(*) FROM sensor_readings {where}")
        page_sql = text(
            f"SELECT {_SELECT_READING_COLS} FROM sensor_readings {where} "
            "ORDER BY recorded_at DESC, id DESC LIMIT :limit OFFSET :offset"
        )
        async with self._engine.connect() as conn:
            total = (await conn.execute(count_sql, params)).scalar_one()
            rows = (
                await conn.execute(page_sql, {**params, "limit": limit, "offset": offset})
            ).mappings().all()
        return [_row_to_reading(r) for r in rows], int(total)

    async def list_devices(self) -> list[Device]:
        sql = text(
            """
            SELECT device_id, location_name, latitude, longitude, is_simulation,
                   first_seen, last_seen, reading_count
            FROM devices ORDER BY last_seen DESC
            """
        )
        async with self._engine.connect() as conn:
            rows = (await conn.execute(sql)).mappings().all()
        return [
            {
                "device_id": r["device_id"],
                "location": {
                    "name": r["location_name"],
                    "latitude": r["latitude"],
                    "longitude": r["longitude"],
                },
                "simulation": r["is_simulation"],
                "first_seen": r["first_seen"],
                "last_seen": r["last_seen"],
                "reading_count": r["reading_count"],
            }
            for r in rows
        ]

    async def save_observation(self, o: dict) -> int:
        sql = text("""
            INSERT INTO satellite_observations
              (area_name, min_lon, min_lat, max_lon, max_lat, baseline_date, observed_date,
               status, valid_fraction, prev_veg_ha, cur_veg_ha, change_ha, change_pct,
               loss_ha, loss_pct, regional_shift, baseline_scene, observed_scene, output_dir)
            VALUES
              (:area_name, :min_lon, :min_lat, :max_lon, :max_lat, :baseline_date, :observed_date,
               :status, :valid_fraction, :prev_veg_ha, :cur_veg_ha, :change_ha, :change_pct,
               :loss_ha, :loss_pct, :regional_shift, :baseline_scene, :observed_scene, :output_dir)
            ON CONFLICT (area_name, baseline_date, observed_date)
              DO UPDATE SET status = EXCLUDED.status
            RETURNING id
        """)
        async with self._engine.begin() as conn:
            return (await conn.execute(sql, o)).scalar_one()

    async def create_alert(self, observation_id: int, area_name: str, result: dict) -> int | None:
        summary = (f"Suspected vegetation loss in {area_name}: "
                   f"{result['loss_candidate_ha']} ha "
                   f"({result['loss_candidate_percent_of_previous']}% of previous vegetation), "
                   f"{result['previous_date']} to {result['current_date']}. Needs verification.")
        async with self._engine.begin() as conn:
            alert_id = (await conn.execute(text("""
                INSERT INTO environmental_alerts (alert_type, observation_id, area_name, summary)
                VALUES ('vegetation_loss_suspected', :oid, :area, :summary)
                ON CONFLICT (observation_id, alert_type) DO NOTHING
                RETURNING id
            """), {"oid": observation_id, "area": area_name, "summary": summary})).scalar_one_or_none()
            if alert_id:
                await conn.execute(text("""
                    INSERT INTO alert_history (alert_id, from_status, to_status, actor, note)
                    VALUES (:id, NULL, 'open', 'system', 'Created by satellite comparison')
                """), {"id": alert_id})
            return alert_id

    async def get_user_by_email(self, email: str) -> dict | None:
        async with self._engine.connect() as conn:
            row = (await conn.execute(
                text(f"SELECT {_USER_COLS} FROM users WHERE LOWER(email) = LOWER(:e)"),
                {"e": email})).mappings().first()
        return dict(row) if row else None

    async def get_user_by_id(self, user_id: int) -> dict | None:
        async with self._engine.connect() as conn:
            row = (await conn.execute(
                text(f"SELECT {_USER_COLS} FROM users WHERE id = :i"),
                {"i": user_id})).mappings().first()
        return dict(row) if row else None

    async def create_user(self, email, password_hash, full_name, role, area_name) -> int:
        async with self._engine.begin() as conn:
            return (await conn.execute(text("""
                INSERT INTO users (email, password_hash, full_name, role, area_name)
                VALUES (:email, :ph, :name, :role, :area) RETURNING id
            """), {"email": email, "ph": password_hash, "name": full_name,
                   "role": role, "area": area_name})).scalar_one()

    async def touch_login(self, user_id: int) -> None:
        async with self._engine.begin() as conn:
            await conn.execute(text("UPDATE users SET last_login_at = NOW() WHERE id = :i"),
                               {"i": user_id})
    async def list_alerts(self, status, limit, offset):
        where = "WHERE status = :status" if status else ""
        f = {"status": status} if status else {}
        async with self._engine.connect() as conn:
            total = (await conn.execute(
                text(f"SELECT COUNT(*) FROM environmental_alerts {where}"), f)).scalar_one()
            rows = (await conn.execute(text(
                f"SELECT id, alert_type, observation_id, area_name, status, summary, created_at, updated_at "
                f"FROM environmental_alerts {where} ORDER BY created_at DESC LIMIT :limit OFFSET :offset"),
                {**f, "limit": limit, "offset": offset})).mappings().all()
        return [dict(r) for r in rows], int(total)

    async def get_alert(self, alert_id):
        async with self._engine.connect() as conn:
            a = (await conn.execute(text("""
                SELECT a.id, a.alert_type, a.observation_id, a.area_name, a.status, a.summary,
                       a.created_at, a.updated_at,
                       o.baseline_date, o.observed_date, o.prev_veg_ha, o.cur_veg_ha,
                       o.change_pct, o.loss_ha, o.loss_pct, o.regional_shift, o.valid_fraction
                FROM environmental_alerts a
                LEFT JOIN satellite_observations o ON o.id = a.observation_id
                WHERE a.id = :i"""), {"i": alert_id})).mappings().first()
            if not a:
                return None
            h = (await conn.execute(text(
                "SELECT from_status, to_status, actor, note, created_at "
                "FROM alert_history WHERE alert_id = :i ORDER BY id"), {"i": alert_id})).mappings().all()
        d = dict(a)
        d["history"] = [dict(x) for x in h]
        return d

    async def update_alert_status(self, alert_id, new_status, actor, note, transitions):
        async with self._engine.begin() as conn:
            row = (await conn.execute(text(
                "SELECT status FROM environmental_alerts WHERE id = :i FOR UPDATE"),
                {"i": alert_id})).first()
            if row is None:
                raise LookupError("alert not found")
            cur = row[0]
            if new_status not in transitions.get(cur, ()):
                raise ValueError(f"cannot move from '{cur}' to '{new_status}'")
            await conn.execute(text(
                "UPDATE environmental_alerts SET status = :s, updated_at = NOW() WHERE id = :i"),
                {"s": new_status, "i": alert_id})
            await conn.execute(text("""
                INSERT INTO alert_history (alert_id, from_status, to_status, actor, note)
                VALUES (:i, :f, :t, :a, :n)"""),
                {"i": alert_id, "f": cur, "t": new_status, "a": actor, "n": note})

    async def set_user_role(self, user_id, role, actor_id):
        async with self._engine.begin() as conn:
            row = (await conn.execute(text(
                "SELECT role FROM users WHERE id = :i FOR UPDATE"), {"i": user_id})).first()
            if row is None:
                raise LookupError("user not found")
            await conn.execute(text("UPDATE users SET role = :r WHERE id = :i"),
                               {"r": role, "i": user_id})
            await conn.execute(text("""
                INSERT INTO audit_logs (actor_id, action, target_type, target_id, metadata)
                VALUES (:a, 'user_role_changed', 'user', :t, CAST(:m AS JSONB))"""),
                {"a": actor_id, "t": str(user_id),
                 "m": json.dumps({"from": row[0], "to": role})})