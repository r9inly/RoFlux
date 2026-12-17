-- RoFlux API database (Cloudflare D1 / SQLite).
-- Safe to run more than once.

-- Accounts --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    user_id     INTEGER PRIMARY KEY,
    username    TEXT,
    id_hash     TEXT NOT NULL,          -- sha256(user_id), for the existence check
    auth_method TEXT,                   -- 'oauth' | 'fallback'
    created_at  INTEGER NOT NULL,
    last_seen   INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_users_hash ON users(id_hash);

CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,        -- sha256(token); the token itself is never stored
    user_id    INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS fallback_verifications (
    verification_id   TEXT PRIMARY KEY,
    user_id           INTEGER NOT NULL,
    universe_id       INTEGER NOT NULL,
    challenge         TEXT NOT NULL,
    local_secret_hash TEXT NOT NULL,
    created_at        INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS user_settings (
    user_id    INTEGER NOT NULL,
    key        TEXT NOT NULL,
    value      TEXT NOT NULL,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, key)
);

-- Perks granted by an admin: donator_1/2/3, legacy_donator, or any custom badge.
CREATE TABLE IF NOT EXISTS user_badges (
    user_id INTEGER NOT NULL,
    badge   TEXT NOT NULL,
    visible INTEGER NOT NULL DEFAULT 1,
    PRIMARY KEY (user_id, badge)
);

-- Image shown for a badge on profiles (custom badges; donator badges have defaults).
CREATE TABLE IF NOT EXISTS badge_images (
    badge TEXT PRIMARY KEY,
    image TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS owned_items (
    user_id INTEGER NOT NULL,
    kind    TEXT NOT NULL,              -- 'border' | 'bert' | 'gamepass'
    value   TEXT NOT NULL,
    PRIMARY KEY (user_id, kind, value)
);

-- Editable JSON documents: borders, berts (frames), settings locks,
-- underrated games, filter words, status page.
CREATE TABLE IF NOT EXISTS config (
    name       TEXT PRIMARY KEY,
    value      TEXT NOT NULL,
    updated_at INTEGER NOT NULL
);

-- Playtime --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS playtime_daily (
    user_id  INTEGER NOT NULL,
    day      TEXT NOT NULL,             -- YYYY-MM-DD (UTC)
    place_id INTEGER NOT NULL,
    seconds  INTEGER NOT NULL,
    PRIMARY KEY (user_id, day, place_id)
);

-- Servers (crowdsourced by the extension) -------------------------------
CREATE TABLE IF NOT EXISTS servers (
    server_id     TEXT PRIMARY KEY,
    place_id      INTEGER NOT NULL,
    datacenter_id INTEGER NOT NULL,
    ip_address    TEXT NOT NULL,
    place_version INTEGER NOT NULL,
    channel_name  TEXT,
    first_seen    INTEGER NOT NULL,
    last_seen     INTEGER NOT NULL,
    last_checked  INTEGER NOT NULL DEFAULT 0,
    active        INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS idx_servers_place ON servers(place_id, active, first_seen);
CREATE INDEX IF NOT EXISTS idx_servers_check ON servers(active, last_checked);
CREATE INDEX IF NOT EXISTS idx_servers_dc ON servers(datacenter_id);

CREATE TABLE IF NOT EXISTS place_versions (
    place_id      INTEGER NOT NULL,
    place_version INTEGER NOT NULL,
    first_seen    INTEGER NOT NULL,
    PRIMARY KEY (place_id, place_version)
);

CREATE TABLE IF NOT EXISTS datacenters (
    datacenter_id INTEGER PRIMARY KEY,
    sample_ip     TEXT NOT NULL,
    city          TEXT,
    region        TEXT,
    country       TEXT,
    country_name  TEXT,
    lat           REAL,
    lon           REAL,
    located_at    INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS check_leases (
    lease      TEXT PRIMARY KEY,
    user_id    INTEGER NOT NULL,
    server_ids TEXT NOT NULL,           -- JSON array
    expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS channel_enrollments (
    day          TEXT NOT NULL,
    binary_type  TEXT NOT NULL,
    channel_name TEXT NOT NULL,
    count        INTEGER NOT NULL,
    PRIMARY KEY (day, binary_type, channel_name)
);

-- Games -----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ai_disclosures (
    place_id     INTEGER PRIMARY KEY,
    ai_disclosure INTEGER NOT NULL DEFAULT 0,  -- set by a moderator
    location     TEXT,
    reasoning    TEXT,
    updated_at   INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS ai_reports (
    place_id   INTEGER NOT NULL,
    user_id    INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (place_id, user_id)
);

-- Moderation ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS moderators (
    user_id INTEGER PRIMARY KEY,
    tier    INTEGER NOT NULL            -- 1 reports/appeals, 2 ban, 3 config, 4 filter scan
);

CREATE TABLE IF NOT EXISTS moderation_reasons (
    reason_id         INTEGER PRIMARY KEY AUTOINCREMENT,
    title             TEXT NOT NULL,
    description       TEXT NOT NULL,
    moderation_status INTEGER NOT NULL,
    disabled_features TEXT NOT NULL DEFAULT '[]',
    duration_hours    INTEGER,          -- NULL = permanent until appealed
    created_at        INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS moderation (
    user_id               INTEGER PRIMARY KEY,
    moderation_status     INTEGER NOT NULL DEFAULT 0,
    reason_id             INTEGER,
    public_moderator_note TEXT,
    internal_notes        TEXT,
    moderated_by          INTEGER,
    moderated_at          INTEGER,
    expires_at            INTEGER,
    automated             INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS moderated_content (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER NOT NULL,
    config_key  TEXT NOT NULL,
    content_value TEXT,
    created_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_modcontent_user ON moderated_content(user_id);

CREATE TABLE IF NOT EXISTS appeals (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id       INTEGER NOT NULL,
    message       TEXT NOT NULL,
    status        INTEGER NOT NULL DEFAULT 1,   -- 1 pending, 2 denied, 3 accepted
    response      TEXT,
    internal_note TEXT,
    submitted_at  INTEGER NOT NULL,
    updated_at    INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_appeals_user ON appeals(user_id, submitted_at);

CREATE TABLE IF NOT EXISTS content_reports (
    report_id         INTEGER PRIMARY KEY AUTOINCREMENT,
    target_user_id    INTEGER NOT NULL,
    config_key        TEXT NOT NULL,
    content_snapshot  TEXT NOT NULL,
    report_count      INTEGER NOT NULL DEFAULT 1,
    status            INTEGER NOT NULL DEFAULT 0, -- 0 pending, 1 resolved
    first_reported_at INTEGER NOT NULL,
    last_reported_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_reports_target ON content_reports(target_user_id, config_key, status);

CREATE TABLE IF NOT EXISTS content_report_reporters (
    report_id   INTEGER NOT NULL,
    reporter_id INTEGER NOT NULL,
    PRIMARY KEY (report_id, reporter_id)
);

CREATE TABLE IF NOT EXISTS moderator_actions (
    action_id    INTEGER PRIMARY KEY AUTOINCREMENT,
    moderator_id INTEGER NOT NULL,
    action_type  TEXT NOT NULL,
    action_target TEXT,
    action_data  TEXT,
    created_at   INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS filter_scan (
    id         INTEGER PRIMARY KEY CHECK (id = 1),
    is_active  INTEGER NOT NULL DEFAULT 0,
    processed  INTEGER NOT NULL DEFAULT 0,
    total      INTEGER NOT NULL DEFAULT 0,
    changes    INTEGER NOT NULL DEFAULT 0,
    start_time INTEGER,
    last_error TEXT
);
INSERT OR IGNORE INTO filter_scan (id) VALUES (1);

-- Simple fixed-window rate limiting.
CREATE TABLE IF NOT EXISTS rate_limits (
    bucket       TEXT PRIMARY KEY,
    window_start INTEGER NOT NULL,
    count        INTEGER NOT NULL
);
