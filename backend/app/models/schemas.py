from datetime import datetime, timezone
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

AQICategory = Literal[
    "Good", "Satisfactory", "Moderate", "Poor", "Very Poor", "Severe", "Invalid"
]

PMValue = Annotated[float, Field(ge=0, le=1000)]  # PMS5003 range
SubIndex = Annotated[int, Field(ge=-1, le=500)]  # -1 = invalid/unavailable


class Location(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    name: str = Field(min_length=1, max_length=128)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)


class SensorReadingIn(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    device_id: str = Field(pattern=r"^[A-Za-z0-9_\-]{3,64}$")
    location: Location

    pm1_0: PMValue
    pm2_5: PMValue
    pm10: PMValue
    temperature: float = Field(ge=-40, le=85)
    humidity: float = Field(ge=0, le=100)
    mq135_raw_adc: int = Field(ge=0, le=4095)  # ESP32 12-bit ADC

    sub_index_pm25: SubIndex
    sub_index_pm10: SubIndex
    aqi: SubIndex
    aqi_category: AQICategory
    dominant_pollutant: str = Field(min_length=1, max_length=12)

    cpcb_official_eligible: bool
    cpcb_compliance_note: str = Field(max_length=96)

    timestamp: datetime
    simulation: bool = False

    @field_validator("timestamp")
    @classmethod
    def _to_utc(cls, v: datetime) -> datetime:
        if v.tzinfo is None:
            return v.replace(tzinfo=timezone.utc)
        return v.astimezone(timezone.utc)


class ReadingOut(SensorReadingIn):
    model_config = ConfigDict(extra="ignore")

    id: str
    received_at: datetime
    server_aqi: int
    server_dominant_pollutant: str
    aqi_verified: bool


class ReadingCreated(BaseModel):
    id: str
    received_at: datetime
    server_aqi: int
    aqi_verified: bool


class PaginatedReadings(BaseModel):
    items: list[ReadingOut]
    total: int
    limit: int
    offset: int


class DeviceOut(BaseModel):
    device_id: str
    location: Location
    simulation: bool
    first_seen: datetime
    last_seen: datetime
    reading_count: int


class DeviceList(BaseModel):
    items: list[DeviceOut]
    total: int


class HealthOut(BaseModel):
    status: Literal["ok", "degraded"]
    database_mode: Literal["mongodb", "postgresql"]
    database_connected: bool
    version: str
    timestamp: datetime