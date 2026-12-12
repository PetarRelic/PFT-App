package com.pftapp.application.stepsync;

import com.pftapp.application.account.UserId;

import java.time.Instant;
import java.util.Objects;
import java.util.Optional;

/** A user's step sync key as stored: only its SHA-256 hash, never the key itself (SYNC-02, DAT-12). */
public record StepSyncKey(UserId userId, String keyHash, Instant createdAt, Optional<Instant> lastUsedAt) {

    public StepSyncKey {
        Objects.requireNonNull(userId, "userId");
        Objects.requireNonNull(keyHash, "keyHash");
        Objects.requireNonNull(createdAt, "createdAt");
        Objects.requireNonNull(lastUsedAt, "lastUsedAt");
    }

    /** SYNC-11a. */
    public StepSyncKey usedAt(Instant at) {
        return new StepSyncKey(userId, keyHash, createdAt, Optional.of(at));
    }

    public StepSyncKeyView view() {
        return new StepSyncKeyView(createdAt, lastUsedAt);
    }
}
