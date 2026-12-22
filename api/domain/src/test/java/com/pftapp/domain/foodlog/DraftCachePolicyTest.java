package com.pftapp.domain.foodlog;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

class DraftCachePolicyTest {

    private static final Instant CONFIRMED = Instant.parse("2026-12-01T08:00:00Z");

    @Test
    @DisplayName("CCH-6: a confirmed draft is reused for 90 days")
    void ninetyDays() {
        assertThat(DraftCachePolicy.isFresh(CONFIRMED, CONFIRMED.plus(Duration.ofDays(90)).minusSeconds(1))).isTrue();
        assertThat(DraftCachePolicy.isFresh(CONFIRMED, CONFIRMED.plus(Duration.ofDays(90)))).isFalse();
    }
}
