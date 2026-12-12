package com.pftapp.application.stepsync;

import com.pftapp.application.account.UserId;

import java.time.Instant;
import java.util.Optional;

/** Port: each user's step sync key, at most one per user (SYNC-03, DAT-12). */
public interface StepSyncKeys {

    Optional<StepSyncKey> findFor(UserId userId);

    Optional<StepSyncKey> findByHash(String keyHash);

    /** Saves the key and removes the user's earlier one. */
    void replace(StepSyncKey key);

    void deleteFor(UserId userId);

    void markUsed(String keyHash, Instant at);
}
