package com.pftapp.domain.scan;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

class ProductCachePolicyTest {

    private static final Instant NOW = Instant.parse("2026-12-12T20:00:00Z");

    @Test
    @DisplayName("BAR-4: a found product is used for 30 days")
    void found() {
        assertThat(ProductCachePolicy.isFresh(true, NOW.minus(Duration.ofDays(30)).plusSeconds(1), NOW)).isTrue();
        assertThat(ProductCachePolicy.isFresh(true, NOW.minus(Duration.ofDays(30)), NOW)).isFalse();
    }

    @Test
    @DisplayName("BAR-4: 'not found' is remembered for 7 days (decision 3)")
    void notFound() {
        assertThat(ProductCachePolicy.isFresh(false, NOW.minus(Duration.ofDays(7)).plusSeconds(1), NOW)).isTrue();
        assertThat(ProductCachePolicy.isFresh(false, NOW.minus(Duration.ofDays(7)), NOW)).isFalse();
    }
}
