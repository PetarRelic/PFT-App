-- Step sync (docs/specs/step-sync.md, DAT-12): each user's key for sending steps from a phone.
-- Only the SHA-256 hash of the key is stored (SYNC-02). One key per user for now (SYNC-03);
-- the label leaves room for a second key, for example the Android app's.
CREATE TABLE step_sync_key (
    id           UUID PRIMARY KEY,
    user_id      UUID        NOT NULL REFERENCES user_account (id) ON DELETE CASCADE,
    label        TEXT        NOT NULL,
    key_hash     TEXT        NOT NULL UNIQUE,
    created_at   TIMESTAMPTZ NOT NULL,
    last_used_at TIMESTAMPTZ,
    UNIQUE (user_id, label)
);
