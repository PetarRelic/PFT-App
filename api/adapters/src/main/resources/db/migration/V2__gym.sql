-- Milestone 4: gym plan and workout logging (docs/specs/gym.md, DAT-4, DAT-5).

-- Moved training days (GYM-06) as comma-separated weekday names, empty for the defaults,
-- and the follow-plan switch (GYM-07g).
CREATE TABLE training_schedule (
    user_id     UUID PRIMARY KEY REFERENCES user_account (id) ON DELETE CASCADE,
    moved_days  TEXT    NOT NULL,
    follow_plan BOOLEAN NOT NULL
);

-- Exercises a user added because the catalogue does not have them (GYM-07c).
CREATE TABLE own_exercise (
    id         UUID PRIMARY KEY,
    user_id    UUID    NOT NULL REFERENCES user_account (id) ON DELETE CASCADE,
    added      BIGINT  GENERATED ALWAYS AS IDENTITY,
    name       TEXT    NOT NULL,
    bodyweight BOOLEAN NOT NULL
);

CREATE INDEX own_exercise_user_idx ON own_exercise (user_id, added);

-- Logged workouts (GYM-03, GYM-07). The id comes from the browser (WRK-1). session_type is NULL for an own
-- workout. The exercises and their sets are one JSON document, so a workout is saved in a single statement.
CREATE TABLE workout (
    id           UUID PRIMARY KEY,
    user_id      UUID        NOT NULL REFERENCES user_account (id) ON DELETE CASCADE,
    session_date DATE        NOT NULL,
    session_type TEXT,
    finished_at  TIMESTAMPTZ NOT NULL,
    late         BOOLEAN     NOT NULL,
    deload       BOOLEAN     NOT NULL,
    exercises    JSONB       NOT NULL
);

CREATE INDEX workout_user_date_idx ON workout (user_id, session_date);
