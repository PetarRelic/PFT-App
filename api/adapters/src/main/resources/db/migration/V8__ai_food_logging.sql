-- AI food logging (docs/specs/ai-food-logging.md).

-- ENT-1: paid features per account. New accounts have none; rows are added by hand for now (ENT-3).
CREATE TABLE user_entitlement (
    user_id     UUID        NOT NULL REFERENCES user_account (id) ON DELETE CASCADE,
    entitlement TEXT        NOT NULL CHECK (entitlement IN ('AI_FOOD_LOG')),
    granted_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, entitlement)
);

-- CCH-1 to CCH-6: phrases a user confirmed. key_hash is a SHA-256; the phrase itself is not stored.
-- draft_rows is [{"foodId", "grams", "amountSource"}], never calories or macros (CCH-2).
CREATE TABLE ai_draft_cache (
    user_id           UUID        NOT NULL REFERENCES user_account (id) ON DELETE CASCADE,
    key_hash          TEXT        NOT NULL,
    draft_rows        JSONB       NOT NULL,
    prompt_version    TEXT        NOT NULL,
    catalogue_version TEXT        NOT NULL,
    created_at        TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (user_id, key_hash)
);

-- AIL-8: AI requests per user and day.
CREATE TABLE ai_daily_usage (
    user_id    UUID    NOT NULL REFERENCES user_account (id) ON DELETE CASCADE,
    usage_date DATE    NOT NULL,
    requests   INTEGER NOT NULL,
    PRIMARY KEY (user_id, usage_date)
);
