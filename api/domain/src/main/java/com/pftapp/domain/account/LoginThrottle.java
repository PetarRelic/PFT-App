package com.pftapp.domain.account;

import java.time.Duration;
import java.time.Instant;
import java.util.Collection;
import java.util.Optional;

/**
 * ACC-02c: 5 failed logins for one email within 15 minutes block that email
 * for 15 minutes from the last failure. Attempts refused while blocked are not counted.
 */
public class LoginThrottle {

    static final int MAX_FAILURES = 5;
    static final Duration WINDOW = Duration.ofMinutes(15);
    static final Duration BLOCK = Duration.ofMinutes(15);

    /** How far back the caller needs to load failures. */
    public static final Duration LOOK_BACK = WINDOW.plus(BLOCK);

    public Optional<Instant> blockedUntil(Collection<Instant> failures, Instant now) {
        Optional<Instant> lastFailure = failures.stream().max(Instant::compareTo);
        return lastFailure
                .filter(last -> countWithinWindowBefore(failures, last) >= MAX_FAILURES)
                .map(last -> last.plus(BLOCK))
                .filter(until -> now.isBefore(until));
    }

    private static long countWithinWindowBefore(Collection<Instant> failures, Instant last) {
        Instant windowStart = last.minus(WINDOW);
        return failures.stream().filter(failure -> !failure.isBefore(windowStart)).count();
    }
}
