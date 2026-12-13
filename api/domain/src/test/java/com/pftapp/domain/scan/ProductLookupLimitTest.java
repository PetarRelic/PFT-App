package com.pftapp.domain.scan;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.Collections;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class ProductLookupLimitTest {

    private static final Instant NOW = Instant.parse("2026-12-12T20:00:00Z");
    private final ProductLookupLimit limit = new ProductLookupLimit();

    @Test
    @DisplayName("BAR-4: up to 10 OFF calls in the last minute are allowed")
    void underLimit() {
        assertThat(limit.allows(Collections.nCopies(9, NOW.minusSeconds(10)), NOW)).isTrue();
    }

    @Test
    @DisplayName("BAR-4: the 11th call within a minute is held back")
    void overLimit() {
        assertThat(limit.allows(Collections.nCopies(10, NOW.minusSeconds(59)), NOW)).isFalse();
    }

    @Test
    @DisplayName("BAR-4: calls older than a minute do not count")
    void oldCalls() {
        List<Instant> calls = Collections.nCopies(10, NOW.minusSeconds(60));

        assertThat(limit.allows(calls, NOW)).isTrue();
        assertThat(limit.countInWindow(calls, NOW)).isZero();
    }
}
