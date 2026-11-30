package com.pftapp.domain.gym;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;

class LoggingWindowTest {

    private static final LocalDate SESSION = LocalDate.of(2026, 11, 30);

    @Test
    @DisplayName("GYM-03g: logged on the day or the next day is on time; later is LATE_LOG")
    void gym03g() {
        assertThat(LoggingWindow.isLate(SESSION, SESSION)).isFalse();
        assertThat(LoggingWindow.isLate(SESSION, SESSION.plusDays(1))).isFalse();
        assertThat(LoggingWindow.isLate(SESSION, SESSION.plusDays(2))).isTrue();
    }

    @Test
    @DisplayName("GYM-03g, GYM-03h: a workout can be logged and corrected up to 7 days after its date")
    void gym03h() {
        assertThat(LoggingWindow.isOpen(SESSION, SESSION)).isTrue();
        assertThat(LoggingWindow.isOpen(SESSION, SESSION.plusDays(7))).isTrue();
        assertThat(LoggingWindow.isOpen(SESSION, SESSION.plusDays(8))).isFalse();
    }

    @Test
    @DisplayName("GYM-03i: a planned session without a workout is missed after the end of the next day")
    void gym03i() {
        assertThat(LoggingWindow.isMissed(SESSION, SESSION.plusDays(1))).isFalse();
        assertThat(LoggingWindow.isMissed(SESSION, SESSION.plusDays(2))).isTrue();
    }
}
