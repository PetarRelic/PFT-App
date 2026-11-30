package com.pftapp.domain.gym;

import com.pftapp.domain.profile.Experience;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.time.DayOfWeek;
import java.util.Arrays;
import java.util.List;

import static java.time.DayOfWeek.FRIDAY;
import static java.time.DayOfWeek.MONDAY;
import static java.time.DayOfWeek.SATURDAY;
import static java.time.DayOfWeek.THURSDAY;
import static java.time.DayOfWeek.TUESDAY;
import static java.time.DayOfWeek.WEDNESDAY;
import static org.assertj.core.api.Assertions.assertThat;

class WeeklySplitTest {

    private final WeeklySplit split = new WeeklySplit();

    @ParameterizedTest(name = "SPL-1: {0}, {1} days, week 1: {2}")
    @CsvSource({
            "BEGINNER, 2, FULL_BODY_A FULL_BODY_B",
            "BEGINNER, 3, FULL_BODY_A FULL_BODY_B FULL_BODY_A",
            "BEGINNER, 4, UPPER LOWER UPPER LOWER",
            "BEGINNER, 5, UPPER LOWER CARDIO UPPER LOWER",
            "BEGINNER, 6, UPPER LOWER CARDIO UPPER LOWER CARDIO",
            "INTERMEDIATE, 2, FULL_BODY_A FULL_BODY_B",
            "INTERMEDIATE, 3, FULL_BODY_A FULL_BODY_B FULL_BODY_C",
            "INTERMEDIATE, 4, UPPER LOWER UPPER LOWER",
            "INTERMEDIATE, 5, UPPER LOWER PUSH PULL LEGS",
            "INTERMEDIATE, 6, PUSH PULL LEGS PUSH PULL LEGS",
            "ADVANCED, 2, FULL_BODY_A FULL_BODY_B",
            "ADVANCED, 3, PUSH PULL LEGS",
            "ADVANCED, 4, UPPER LOWER UPPER LOWER",
            "ADVANCED, 5, UPPER LOWER PUSH PULL LEGS",
            "ADVANCED, 6, PUSH PULL LEGS PUSH PULL LEGS",
    })
    void spl1(Experience experience, int days, String expected) {
        assertThat(split.sessions(experience, days, 1)).isEqualTo(types(expected));
    }

    @Test
    @DisplayName("GYM-01g: beginners on 3 days alternate A, B, A and B, A, B across weeks")
    void gym01g() {
        assertThat(split.sessions(Experience.BEGINNER, 3, 2)).isEqualTo(types("FULL_BODY_B FULL_BODY_A FULL_BODY_B"));
        assertThat(split.sessions(Experience.BEGINNER, 3, 3)).isEqualTo(types("FULL_BODY_A FULL_BODY_B FULL_BODY_A"));
        assertThat(split.sessions(Experience.INTERMEDIATE, 3, 2)).isEqualTo(types("FULL_BODY_A FULL_BODY_B FULL_BODY_C"));
    }

    @ParameterizedTest(name = "SPL-2: {0} days default to {1}")
    @CsvSource({
            "2, MONDAY THURSDAY",
            "3, MONDAY WEDNESDAY FRIDAY",
            "4, MONDAY TUESDAY THURSDAY FRIDAY",
            "5, MONDAY TUESDAY WEDNESDAY FRIDAY SATURDAY",
            "6, MONDAY TUESDAY WEDNESDAY THURSDAY FRIDAY SATURDAY",
    })
    void spl2(int days, String expected) {
        List<DayOfWeek> weekdays = Arrays.stream(expected.split(" ")).map(DayOfWeek::valueOf).toList();

        assertThat(WeeklySplit.defaultDays(days)).isEqualTo(weekdays);
    }

    @Test
    @DisplayName("SPL-a: beginner, 3 days: Mon FB-A, Wed FB-B, Fri FB-A")
    void splA() {
        assertThat(split.schedule(Experience.BEGINNER, WeeklySplit.defaultDays(3), 1))
                .containsExactly(new ScheduledSession(MONDAY, SessionType.FULL_BODY_A),
                        new ScheduledSession(WEDNESDAY, SessionType.FULL_BODY_B),
                        new ScheduledSession(FRIDAY, SessionType.FULL_BODY_A));
    }

    @Test
    @DisplayName("SPL-b: beginner, 6 days: Mon U, Tue L, Thu U, Fri L, cardio Wed and Sat")
    void splB() {
        assertThat(split.schedule(Experience.BEGINNER, WeeklySplit.defaultDays(6), 1))
                .containsExactly(new ScheduledSession(MONDAY, SessionType.UPPER),
                        new ScheduledSession(TUESDAY, SessionType.LOWER),
                        new ScheduledSession(WEDNESDAY, SessionType.CARDIO),
                        new ScheduledSession(THURSDAY, SessionType.UPPER),
                        new ScheduledSession(FRIDAY, SessionType.LOWER),
                        new ScheduledSession(SATURDAY, SessionType.CARDIO));
    }

    @Test
    @DisplayName("SPL-c: intermediate, 5 days: Mon U, Tue L, Wed Push, Fri Pull, Sat Legs")
    void splC() {
        assertThat(split.schedule(Experience.INTERMEDIATE, WeeklySplit.defaultDays(5), 1))
                .containsExactly(new ScheduledSession(MONDAY, SessionType.UPPER),
                        new ScheduledSession(TUESDAY, SessionType.LOWER),
                        new ScheduledSession(WEDNESDAY, SessionType.PUSH),
                        new ScheduledSession(FRIDAY, SessionType.PULL),
                        new ScheduledSession(SATURDAY, SessionType.LEGS));
    }

    @Test
    @DisplayName("GYM-06a: moved days keep the session order")
    void gym06a() {
        assertThat(split.schedule(Experience.BEGINNER, List.of(WEDNESDAY, TUESDAY, SATURDAY), 1))
                .containsExactly(new ScheduledSession(TUESDAY, SessionType.FULL_BODY_A),
                        new ScheduledSession(WEDNESDAY, SessionType.FULL_BODY_B),
                        new ScheduledSession(SATURDAY, SessionType.FULL_BODY_A));
    }

    private static List<SessionType> types(String names) {
        return Arrays.stream(names.split(" ")).map(SessionType::valueOf).toList();
    }
}
