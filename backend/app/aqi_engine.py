"""Python port of firmware/aqi_calculator.h (CPCB National AQI).

Used server-side to independently re-compute the AQI from raw PM values and
flag payloads where the device-reported AQI disagrees.
"""
import math
from dataclasses import dataclass

# (bp_lo, bp_hi, i_lo, i_hi) -- identical to the firmware tables
PM25_BREAKPOINTS = (
    (0.0, 30.0, 0, 50),
    (30.0, 60.0, 51, 100),
    (60.0, 90.0, 101, 200),
    (90.0, 120.0, 201, 300),
    (120.0, 250.0, 301, 400),
    (250.0, 500.0, 401, 500),
)

PM10_BREAKPOINTS = (
    (0.0, 50.0, 0, 50),
    (50.0, 100.0, 51, 100),
    (100.0, 250.0, 101, 200),
    (250.0, 350.0, 201, 300),
    (350.0, 430.0, 301, 400),
    (430.0, 600.0, 401, 500),
)

AQI_TOLERANCE = 1  # allows for float32 vs float64 rounding differences


def _round_half_up(x: float) -> int:
    return int(math.floor(x + 0.5))


def compute_sub_index(concentration: float | None, table: tuple) -> int:
    """Returns -1 for invalid input, otherwise 0-500."""
    if concentration is None or math.isnan(concentration) or concentration < 0.0:
        return -1

    bp_lo, bp_hi, i_lo, i_hi = table[0]
    if concentration <= bp_hi:
        ratio = (concentration - bp_lo) / (bp_hi - bp_lo)
        return _round_half_up(ratio * (i_hi - i_lo) + i_lo)

    for bp_lo, bp_hi, i_lo, i_hi in table[1:]:
        if concentration <= bp_hi:
            eff_lo = bp_lo + 1.0
            if concentration < eff_lo:
                eff_lo = bp_lo
            sub_idx = ((i_hi - i_lo) / (bp_hi - eff_lo)) * (concentration - eff_lo) + i_lo
            return min(max(_round_half_up(sub_idx), i_lo), 500)

    return 500


def get_category(aqi: int) -> str:
    if aqi < 0:
        return "Invalid"
    if aqi <= 50:
        return "Good"
    if aqi <= 100:
        return "Satisfactory"
    if aqi <= 200:
        return "Moderate"
    if aqi <= 300:
        return "Poor"
    if aqi <= 400:
        return "Very Poor"
    return "Severe"


@dataclass(frozen=True)
class AQIVerification:
    sub_index_pm25: int
    sub_index_pm10: int
    aqi: int
    category: str
    dominant_pollutant: str
    matches_device: bool


def verify_reading(
    pm2_5: float,
    pm10: float,
    device_sub_index_pm25: int,
    device_sub_index_pm10: int,
    device_aqi: int,
) -> AQIVerification:
    sub25 = compute_sub_index(pm2_5, PM25_BREAKPOINTS)
    sub10 = compute_sub_index(pm10, PM10_BREAKPOINTS)

    aqi = -1
    dominant = "NONE"
    if sub25 >= 0:
        aqi, dominant = sub25, "PM2.5"
    if sub10 >= 0 and sub10 > aqi:  # strict '>' mirrors firmware tie-break
        aqi, dominant = sub10, "PM10"

    matches = (
        abs(sub25 - device_sub_index_pm25) <= AQI_TOLERANCE
        and abs(sub10 - device_sub_index_pm10) <= AQI_TOLERANCE
        and abs(aqi - device_aqi) <= AQI_TOLERANCE
    )
    return AQIVerification(sub25, sub10, aqi, get_category(aqi), dominant, matches)