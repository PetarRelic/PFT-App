package com.pftapp.domain.foodlog;

import java.time.Duration;
import java.time.Instant;

/** CCH-6: how long a confirmed draft answers the same phrase. */
public final class DraftCachePolicy {

    private static final Duration LIFETIME = Duration.ofDays(90);

    private DraftCachePolicy() {
    }

    public static boolean isFresh(Instant confirmedAt, Instant now) {
        return now.isBefore(confirmedAt.plus(LIFETIME));
    }
}
