-- Milestone 5: progress tracking (docs/specs/progress.md, DAT-6, DAT-7).

-- One row per user and day: weight, waist and steps, each optional (LOG-1).
CREATE TABLE daily_log (
    user_id   UUID          NOT NULL REFERENCES user_account (id) ON DELETE CASCADE,
    log_date  DATE          NOT NULL,
    weight_kg NUMERIC(4, 1),
    waist_cm  NUMERIC(4, 1),
    steps     INTEGER,
    PRIMARY KEY (user_id, log_date),
    CHECK (weight_kg IS NOT NULL OR waist_cm IS NOT NULL OR steps IS NOT NULL)
);

-- Answers to check-in suggestions (kind SUGGESTION, PROG-04b, PROG-04c) and CHK-7 weight updates (kind NEW_WEIGHT),
-- at most one of each kind per check-in week. The calorie target is not stored (DAT-7).
CREATE TABLE plan_change (
    user_id     UUID        NOT NULL REFERENCES user_account (id) ON DELETE CASCADE,
    week_start  DATE        NOT NULL,
    kind        TEXT        NOT NULL,
    kcal_change INTEGER     NOT NULL,
    step_change INTEGER     NOT NULL,
    weight_kg   NUMERIC(4, 1),
    accepted    BOOLEAN     NOT NULL,
    answered_at TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (user_id, week_start, kind)
);

-- LOG-3: the onboarding weight of existing accounts is their first weight entry, on the plan date.
INSERT INTO daily_log (user_id, log_date, weight_kg)
SELECT user_id, plan_date, weight_kg
FROM profile
WHERE plan_date IS NOT NULL AND weight_kg IS NOT NULL;
