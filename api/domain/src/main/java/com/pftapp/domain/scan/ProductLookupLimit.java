package com.pftapp.domain.scan;

import java.time.Duration;
import java.time.Instant;
import java.util.Collection;

/** BAR-4: at most 10 Open Food Facts calls a minute for all users, below OFF's 15 product reads a minute. */
public class ProductLookupLimit {

    public static final Duration WINDOW = Duration.ofMinutes(1);
    static final int MAX_CALLS = 10;

    public boolean allows(Collection<Instant> calls, Instant now) {
        return countInWindow(calls, now) < MAX_CALLS;
    }

    /** BAR-8: the count logged when a call is held back. */
    public long countInWindow(Collection<Instant> calls, Instant now) {
        Instant windowStart = now.minus(WINDOW);
        return calls.stream().filter(call -> call.isAfter(windowStart)).count();
    }
}
