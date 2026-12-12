package com.pftapp.domain.stepsync;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class SyncThrottleTest {

    private static final Instant NOW = Instant.parse("2026-12-12T22:00:00Z");

    private final SyncThrottle throttle = new SyncThrottle();

    private static List<Instant> everyMinuteBefore(Instant end, int count) {
        List<Instant> requests = new ArrayList<>();
        for (int minutes = count; minutes >= 1; minutes--) {
            requests.add(end.minus(Duration.ofMinutes(minutes)));
        }
        return requests;
    }

    @Test
    @DisplayName("SYNC-11: up to 30 requests in the last hour are allowed")
    void belowLimit() {
        assertThat(throttle.retryAfter(everyMinuteBefore(NOW, 29), NOW)).isEmpty();
    }

    @Test
    @DisplayName("SYNC-11: the 31st request within an hour waits until the oldest one is an hour old")
    void atLimit() {
        List<Instant> thirty = everyMinuteBefore(NOW, 30);

        assertThat(throttle.retryAfter(thirty, NOW)).contains(Duration.ofMinutes(30));
    }

    @Test
    @DisplayName("SYNC-11: requests older than an hour do not count")
    void oldRequestsForgotten() {
        List<Instant> old = everyMinuteBefore(NOW.minus(Duration.ofHours(1)), 40);

        assertThat(throttle.retryAfter(old, NOW)).isEmpty();
    }
}
