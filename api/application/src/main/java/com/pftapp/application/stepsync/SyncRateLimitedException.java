package com.pftapp.application.stepsync;

import java.time.Duration;

/** SYNC-11: more than 30 requests in an hour with one key. */
public class SyncRateLimitedException extends RuntimeException {

    private final Duration retryAfter;

    public SyncRateLimitedException(Duration retryAfter) {
        super("Too many step syncs; retry after " + retryAfter);
        this.retryAfter = retryAfter;
    }

    public Duration retryAfter() {
        return retryAfter;
    }
}
