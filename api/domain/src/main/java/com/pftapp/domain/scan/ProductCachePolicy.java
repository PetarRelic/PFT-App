package com.pftapp.domain.scan;

import java.time.Duration;
import java.time.Instant;

/** BAR-4: how long an Open Food Facts answer is used before asking again. */
public final class ProductCachePolicy {

    static final Duration FOUND = Duration.ofDays(30);
    static final Duration NOT_FOUND = Duration.ofDays(7);

    private ProductCachePolicy() {
    }

    public static boolean isFresh(boolean found, Instant fetchedAt, Instant now) {
        Duration keep = found ? FOUND : NOT_FOUND;
        return fetchedAt.plus(keep).isAfter(now);
    }
}
