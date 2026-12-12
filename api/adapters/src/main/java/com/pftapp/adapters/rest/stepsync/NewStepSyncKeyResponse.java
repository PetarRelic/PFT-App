package com.pftapp.adapters.rest.stepsync;

import java.time.Instant;

/** SYNC-01: the new key, shown once. */
public record NewStepSyncKeyResponse(String key, Instant createdAt) {
}
