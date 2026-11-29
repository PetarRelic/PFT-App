-- Milestone 3: accounts, sessions and questionnaire answers (docs/specs/accounts-onboarding.md, DAT-1, DAT-2).

CREATE TABLE user_account (
    id            UUID PRIMARY KEY,
    email         TEXT        NOT NULL UNIQUE,
    password_hash TEXT        NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL
);

CREATE TABLE refresh_token (
    token_hash TEXT PRIMARY KEY,
    user_id    UUID        NOT NULL REFERENCES user_account (id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at    TIMESTAMPTZ
);

CREATE INDEX refresh_token_user_idx ON refresh_token (user_id);

-- Failed logins per email (ACC-02c). Not linked to user_account: unknown emails are counted too.
CREATE TABLE login_attempt (
    email     TEXT        NOT NULL,
    failed_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX login_attempt_email_idx ON login_attempt (email, failed_at);

-- One row per user. A step's columns are NULL until the step is answered (PRF-00c).
-- Sets are stored as comma-separated enum names.
CREATE TABLE profile (
    user_id                UUID PRIMARY KEY REFERENCES user_account (id) ON DELETE CASCADE,
    sex                    TEXT,
    birth_date             DATE,
    height_cm              NUMERIC(5, 1),
    weight_kg              NUMERIC(5, 1),
    activity_level         TEXT,
    goal_weight_kg         NUMERIC(5, 1),
    pace                   TEXT,
    days_per_week          SMALLINT,
    session_minutes        SMALLINT,
    experience             TEXT,
    equipment              TEXT,
    diet_type              TEXT,
    allergies              TEXT,
    disliked_groups        TEXT,
    meals_per_day          SMALLINT,
    carb_style             TEXT,
    health_conditions      TEXT,
    disclaimer_version     SMALLINT,
    disclaimer_accepted_at TIMESTAMPTZ,
    plan_date              DATE
);
