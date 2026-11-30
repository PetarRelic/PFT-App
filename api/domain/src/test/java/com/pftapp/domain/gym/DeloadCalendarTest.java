package com.pftapp.domain.gym;

import com.pftapp.domain.profile.Experience;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;

import static com.pftapp.domain.gym.WorkoutFixtures.logged;
import static com.pftapp.domain.gym.WorkoutFixtures.workout;
import static org.assertj.core.api.Assertions.assertThat;

class DeloadCalendarTest {

    private static final LocalDate PLAN_DATE = LocalDate.of(2026, 12, 2);
    private static final LocalDate WEEK_1 = LocalDate.of(2026, 11, 30);

    private static LocalDate week(int number) {
        return WEEK_1.plusWeeks(number - 1);
    }

    private static ExerciseHistory twoExercisesFlatFourTimes() {
        LocalDate[] days = {WEEK_1, WEEK_1.plusDays(2), WEEK_1.plusDays(4), WEEK_1.plusDays(7)};
        List<Workout> workouts = java.util.Arrays.stream(days)
                .map(day -> workout(day, logged("barbell-bench-press", 60, 8, 8), logged("barbell-row", 60, 8, 8)))
                .toList();
        return new ExerciseHistory(workouts);
    }

    @Test
    @DisplayName("GYM-01g: week 1 is the Monday week that holds the plan date")
    void weekNumbers() {
        DeloadCalendar calendar = new DeloadCalendar(Experience.BEGINNER, PLAN_DATE, new ExerciseHistory(List.of()));

        assertThat(calendar.weekNumber(PLAN_DATE)).isEqualTo(1);
        assertThat(calendar.weekNumber(WEEK_1)).isEqualTo(1);
        assertThat(calendar.weekNumber(LocalDate.of(2026, 12, 6))).isEqualTo(1);
        assertThat(calendar.weekNumber(LocalDate.of(2026, 12, 7))).isEqualTo(2);
        assertThat(calendar.weekNumber(LocalDate.of(2026, 11, 1))).isEqualTo(1);
    }

    @Test
    @DisplayName("PRG-6: intermediate and advanced deload every 6th week")
    void everySixthWeek() {
        DeloadCalendar calendar = new DeloadCalendar(Experience.INTERMEDIATE, PLAN_DATE, new ExerciseHistory(List.of()));

        assertThat(calendar.isDeloadWeek(week(5))).isFalse();
        assertThat(calendar.isDeloadWeek(week(6).plusDays(3))).isTrue();
        assertThat(calendar.isDeloadWeek(week(7))).isFalse();
        assertThat(calendar.isDeloadWeek(week(12))).isTrue();
        assertThat(new DeloadCalendar(Experience.ADVANCED, PLAN_DATE, new ExerciseHistory(List.of())).isDeloadWeek(week(6)))
                .isTrue();
    }

    @Test
    @DisplayName("PRG-6: beginners have no planned deload")
    void beginners() {
        DeloadCalendar calendar = new DeloadCalendar(Experience.BEGINNER, PLAN_DATE, new ExerciseHistory(List.of()));

        assertThat(calendar.isDeloadWeek(week(6))).isFalse();
        assertThat(calendar.isDeloadWeek(LocalDate.of(2026, 11, 1))).isFalse();
    }

    @Test
    @DisplayName("PRG-6: 2 stalled exercises make the next week a deload, and the stalls start again after it")
    void stallDeload() {
        DeloadCalendar calendar = new DeloadCalendar(Experience.BEGINNER, PLAN_DATE, twoExercisesFlatFourTimes());

        assertThat(calendar.isDeloadWeek(week(2))).isFalse();
        assertThat(calendar.isDeloadWeek(week(3))).isTrue();
        assertThat(calendar.isDeloadWeek(week(4))).isFalse();
    }

    @Test
    @DisplayName("GYM-04e: after a deload week the 6-week count starts again")
    void countRestarts() {
        DeloadCalendar calendar = new DeloadCalendar(Experience.INTERMEDIATE, PLAN_DATE, twoExercisesFlatFourTimes());

        assertThat(calendar.isDeloadWeek(week(3))).isTrue();
        assertThat(calendar.isDeloadWeek(week(6))).isFalse();
        assertThat(calendar.isDeloadWeek(week(9))).isTrue();
    }
}
