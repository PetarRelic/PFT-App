package com.pftapp.domain.gym;

import com.pftapp.domain.profile.Experience;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.DayOfWeek;
import java.util.List;

import static java.time.DayOfWeek.FRIDAY;
import static java.time.DayOfWeek.MONDAY;
import static java.time.DayOfWeek.SATURDAY;
import static java.time.DayOfWeek.SUNDAY;
import static java.time.DayOfWeek.THURSDAY;
import static java.time.DayOfWeek.TUESDAY;
import static java.time.DayOfWeek.WEDNESDAY;
import static org.assertj.core.api.Assertions.assertThat;

class ScheduleCheckTest {

    private final WeeklySplit split = new WeeklySplit();
    private final ScheduleCheck check = new ScheduleCheck();

    private List<ScheduleConflict> conflicts(Experience experience, DayOfWeek... days) {
        return check.conflicts(experience, split.schedule(experience, List.of(days), 1));
    }

    @Test
    @DisplayName("SPL-d: a beginner moving the 4-day plan to Mon to Thu lifts more than 2 days in a row")
    void splD() {
        assertThat(conflicts(Experience.BEGINNER, MONDAY, TUESDAY, WEDNESDAY, THURSDAY))
                .containsExactly(new ScheduleConflict(ScheduleConflict.Reason.TOO_MANY_DAYS_IN_A_ROW,
                        List.of(MONDAY, TUESDAY, WEDNESDAY, THURSDAY)));
    }

    @Test
    @DisplayName("SPL-3: an intermediate may lift Mon to Thu on upper / lower")
    void intermediateMayLiftFourInARow() {
        assertThat(conflicts(Experience.INTERMEDIATE, MONDAY, TUESDAY, WEDNESDAY, THURSDAY)).isEmpty();
    }

    @Test
    @DisplayName("SPL-3: the default days never conflict")
    void defaultsAreValid() {
        for (Experience experience : Experience.values()) {
            for (int days = 2; days <= 6; days++) {
                assertThat(conflicts(experience, WeeklySplit.defaultDays(days).toArray(DayOfWeek[]::new)))
                        .as("%s, %d days", experience, days).isEmpty();
            }
        }
    }

    @Test
    @DisplayName("GYM-06b: full body on two days in a row clashes")
    void fullBodyClash() {
        assertThat(conflicts(Experience.BEGINNER, MONDAY, TUESDAY, FRIDAY))
                .containsExactly(new ScheduleConflict(ScheduleConflict.Reason.SAME_MUSCLES_IN_A_ROW, List.of(MONDAY, TUESDAY)));
    }

    @Test
    @DisplayName("GYM-06b: Sunday and the next Monday count as days in a row")
    void weekWraps() {
        assertThat(conflicts(Experience.INTERMEDIATE, MONDAY, SUNDAY))
                .containsExactly(new ScheduleConflict(ScheduleConflict.Reason.SAME_MUSCLES_IN_A_ROW, List.of(SUNDAY, MONDAY)));
    }

    @Test
    @DisplayName("GYM-06b: push then pull on days in a row does not clash")
    void pushPullDoNotClash() {
        assertThat(conflicts(Experience.ADVANCED, MONDAY, TUESDAY, WEDNESDAY)).isEmpty();
    }

    @Test
    @DisplayName("GYM-06b: upper clashes with push and pull, lower with legs, full body with all, cardio with none")
    void clashTable() {
        assertThat(SessionType.UPPER.clashesWith(SessionType.PUSH)).isTrue();
        assertThat(SessionType.UPPER.clashesWith(SessionType.PULL)).isTrue();
        assertThat(SessionType.UPPER.clashesWith(SessionType.LOWER)).isFalse();
        assertThat(SessionType.LOWER.clashesWith(SessionType.LEGS)).isTrue();
        assertThat(SessionType.FULL_BODY_A.clashesWith(SessionType.PULL)).isTrue();
        assertThat(SessionType.PUSH.clashesWith(SessionType.PULL)).isFalse();
        assertThat(SessionType.CARDIO.clashesWith(SessionType.FULL_BODY_A)).isFalse();
    }

    @Test
    @DisplayName("GYM-01f: cardio days do not count as lifting days in a row")
    void cardioBreaksTheRow() {
        assertThat(conflicts(Experience.BEGINNER, MONDAY, TUESDAY, WEDNESDAY, THURSDAY, FRIDAY)).isEmpty();
        assertThat(conflicts(Experience.BEGINNER, MONDAY, TUESDAY, WEDNESDAY, THURSDAY, FRIDAY, SATURDAY)).isEmpty();
    }

    @Test
    @DisplayName("SPL-3: a beginner lifting Sat, Sun and Mon is 3 days in a row across the week end")
    void beginnerRowAcrossWeekEnd() {
        assertThat(conflicts(Experience.BEGINNER, MONDAY, WEDNESDAY, SATURDAY, SUNDAY))
                .containsExactly(new ScheduleConflict(ScheduleConflict.Reason.TOO_MANY_DAYS_IN_A_ROW,
                        List.of(SATURDAY, SUNDAY, MONDAY)));
    }
}
