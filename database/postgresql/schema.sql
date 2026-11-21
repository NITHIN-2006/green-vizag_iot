-- GreenVizag PostgreSQL schema
-- Apply: psql -U postgres -d greenvizag -f database/postgresql/schema.sql
-- CREATE DATABASE greenvizag IF NOT EXISTS;
CREATE TABLE IF NOT EXISTS devices (
    device_id      VARCHAR(64)      PRIMARY KEY,
    location_name  VARCHAR(128)     NOT NULL,
    latitude       DOUBLE PRECISION NOT NULL CHECK (latitude  BETWEEN -90  AND 90),
    longitude      DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
    is_simulation  BOOLEAN          NOT NULL DEFAULT FALSE,
    first_seen     TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
    last_seen      TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
    reading_count  BIGINT           NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_devices_last_seen ON devices (last_seen DESC);

CREATE TABLE IF NOT EXISTS sensor_readings (
    id                         BIGSERIAL        PRIMARY KEY,
    device_id                  VARCHAR(64)      NOT NULL
        REFERENCES devices (device_id) ON UPDATE CASCADE ON DELETE CASCADE,

    -- location snapshot at time of reading
    location_name              VARCHAR(128)     NOT NULL,
    latitude                   DOUBLE PRECISION NOT NULL CHECK (latitude  BETWEEN -90  AND 90),
    longitude                  DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),

    -- raw sensor data
    pm1_0                      DOUBLE PRECISION NOT NULL CHECK (pm1_0  BETWEEN 0 AND 1000),
    pm2_5                      DOUBLE PRECISION NOT NULL CHECK (pm2_5  BETWEEN 0 AND 1000),
    pm10                       DOUBLE PRECISION NOT NULL CHECK (pm10   BETWEEN 0 AND 1000),
    temperature                DOUBLE PRECISION NOT NULL CHECK (temperature BETWEEN -40 AND 85),
    humidity                   DOUBLE PRECISION NOT NULL CHECK (humidity    BETWEEN 0   AND 100),
    mq135_raw_adc              INTEGER          NOT NULL CHECK (mq135_raw_adc BETWEEN 0 AND 4095),

    -- device-computed CPCB values
    sub_index_pm25             SMALLINT         NOT NULL CHECK (sub_index_pm25 BETWEEN -1 AND 500),
    sub_index_pm10             SMALLINT         NOT NULL CHECK (sub_index_pm10 BETWEEN -1 AND 500),
    aqi                        SMALLINT         NOT NULL CHECK (aqi BETWEEN -1 AND 500),
    aqi_category               VARCHAR(24)      NOT NULL CHECK (aqi_category IN
        ('Good','Satisfactory','Moderate','Poor','Very Poor','Severe','Invalid')),
    dominant_pollutant         VARCHAR(12)      NOT NULL,
    cpcb_official_eligible     BOOLEAN          NOT NULL,
    cpcb_compliance_note       VARCHAR(96)      NOT NULL,

    -- timing / provenance
    recorded_at                TIMESTAMPTZ      NOT NULL,  -- device NTP timestamp (UTC)
    received_at                TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
    is_simulation              BOOLEAN          NOT NULL DEFAULT FALSE,

    -- server-side verification
    server_aqi                 SMALLINT         NOT NULL CHECK (server_aqi BETWEEN -1 AND 500),
    server_dominant_pollutant  VARCHAR(12)      NOT NULL,
    aqi_verified               BOOLEAN          NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_readings_device_time
    ON sensor_readings (device_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_readings_time
    ON sensor_readings (recorded_at DESC);
CREATE TABLE IF NOT EXISTS satellite_observations (
    id              BIGSERIAL PRIMARY KEY,
    area_name       VARCHAR(128) NOT NULL,
    min_lon DOUBLE PRECISION NOT NULL, min_lat DOUBLE PRECISION NOT NULL,
    max_lon DOUBLE PRECISION NOT NULL, max_lat DOUBLE PRECISION NOT NULL,
    baseline_date   DATE NOT NULL,
    observed_date   DATE NOT NULL,
    status          VARCHAR(32) NOT NULL,
    valid_fraction  DOUBLE PRECISION,
    prev_veg_ha     DOUBLE PRECISION,
    cur_veg_ha      DOUBLE PRECISION,
    change_ha       DOUBLE PRECISION,
    change_pct      DOUBLE PRECISION,
    loss_ha         DOUBLE PRECISION,
    loss_pct        DOUBLE PRECISION,
    regional_shift  DOUBLE PRECISION,
    baseline_scene  TEXT NOT NULL,
    observed_scene  TEXT NOT NULL,
    output_dir      TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (area_name, baseline_date, observed_date)   -- no duplicate jobs
);

CREATE TABLE IF NOT EXISTS environmental_alerts (
    id              BIGSERIAL PRIMARY KEY,
    alert_type      VARCHAR(48) NOT NULL,
    observation_id  BIGINT REFERENCES satellite_observations(id) ON DELETE CASCADE,
    area_name       VARCHAR(128) NOT NULL,
    status          VARCHAR(24) NOT NULL DEFAULT 'open'
        CHECK (status IN ('open','acknowledged','inspection_required','verified','false_positive','closed')),
    summary         TEXT NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (observation_id, alert_type)
);

CREATE TABLE IF NOT EXISTS alert_history (
    id          BIGSERIAL PRIMARY KEY,
    alert_id    BIGINT NOT NULL REFERENCES environmental_alerts(id) ON DELETE CASCADE,
    from_status VARCHAR(24),
    to_status   VARCHAR(24) NOT NULL,
    actor       VARCHAR(64) NOT NULL,
    note        TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS users (
    id            BIGSERIAL PRIMARY KEY,
    email         VARCHAR(254) NOT NULL,
    password_hash TEXT NOT NULL,
    full_name     VARCHAR(128) NOT NULL,
    role          VARCHAR(20) NOT NULL DEFAULT 'INDIVIDUAL'
        CHECK (role IN ('INDIVIDUAL','GVMC_AUTHORITY','ADMIN')),
    area_name     VARCHAR(128),
    is_active     BOOLEAN NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_login_at TIMESTAMPTZ
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email ON users (LOWER(email));
CREATE TABLE IF NOT EXISTS audit_logs (
    id          BIGSERIAL PRIMARY KEY,
    actor_id    BIGINT REFERENCES users(id) ON DELETE SET NULL,
    action      VARCHAR(64) NOT NULL,
    target_type VARCHAR(32),
    target_id   VARCHAR(64),
    outcome     VARCHAR(16) NOT NULL DEFAULT 'success',
    metadata    JSONB,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);