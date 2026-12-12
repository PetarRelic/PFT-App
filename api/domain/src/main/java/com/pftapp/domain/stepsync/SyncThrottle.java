package com.pftapp.domain.stepsync;

import java.time.Duration;
import java.time.Instant;
import java.util.Collection;
import java.util.Optional;

/** SYNC-11: a step sync key may send at most 30 requests in any hour. */
public class SyncThrottle {

    static final int MAX_REQUESTS = 30;

    /** How far back the caller needs to keep requests. */
    public static final Duration WINDOW = Duration.ofHours(1);

    /** How long to wait before the next request is allowed, or empty when it is allowed now. */
    public Optional<Duration> retryAfter(Collection<Instant> requests, Instant now) {
        Instant windowStart = now.minus(WINDOW);
        var recent = requests.stream().filter(request -> request.isAfter(windowStart)).sorted().toList();
        if (recent.size() < MAX_REQUESTS) {
            return Optional.empty();
        }
        Instant oldestCounted = recent.get(recent.size() - MAX_REQUESTS);
        return Optional.of(Duration.between(now, oldestCounted.plus(WINDOW)));
    }
}
