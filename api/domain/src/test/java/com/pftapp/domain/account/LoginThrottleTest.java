package com.pftapp.domain.account;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;

class LoginThrottleTest {

    private static final Instant START = Instant.parse("2026-11-29T20:00:00Z");

    private final LoginThrottle throttle = new LoginThrottle();

    @Test
    @DisplayName("ACC-02c: 4 failures do not block")
    void fourFailuresDoNotBlock() {
        assertThat(throttle.blockedUntil(failuresEveryMinute(4), START.plus(minutes(5)))).isEmpty();
    }

    @Test
    @DisplayName("ACC-02c: 5 failures within 15 minutes block for 15 minutes from the last failure")
    void fiveFailuresBlock() {
        List<Instant> failures = failuresEveryMinute(5);
        Instant lastFailure = START.plus(minutes(4));

        assertThat(throttle.blockedUntil(failures, lastFailure.plus(minutes(1)))).contains(lastFailure.plus(minutes(15)));
    }

    @Test
    @DisplayName("ACC-02c: the block ends 15 minutes after the last failure")
    void blockEnds() {
        Instant lastFailure = START.plus(minutes(4));

        assertThat(throttle.blockedUntil(failuresEveryMinute(5), lastFailure.plus(minutes(15)))).isEmpty();
    }

    @Test
    @DisplayName("ACC-02c: 5 failures spread over more than 15 minutes do not block")
    void spreadFailuresDoNotBlock() {
        List<Instant> failures = IntStream.range(0, 5).mapToObj(i -> START.plus(minutes(4L * i))).toList();

        assertThat(throttle.blockedUntil(failures, START.plus(minutes(17)))).isEmpty();
    }

    @Test
    @DisplayName("ACC-02c: failures can arrive in any order")
    void orderDoesNotMatter() {
        List<Instant> failures = failuresEveryMinute(5).reversed();

        assertThat(throttle.blockedUntil(failures, START.plus(minutes(5)))).contains(START.plus(minutes(19)));
    }

    @Test
    @DisplayName("ACC-02c: only failures from the last 30 minutes are needed")
    void lookBackWindow() {
        assertThat(LoginThrottle.LOOK_BACK).isEqualTo(minutes(30));
    }

    private static List<Instant> failuresEveryMinute(int count) {
        return IntStream.range(0, count).mapToObj(i -> START.plus(minutes(i))).toList();
    }

    private static Duration minutes(long value) {
        return Duration.ofMinutes(value);
    }
}
