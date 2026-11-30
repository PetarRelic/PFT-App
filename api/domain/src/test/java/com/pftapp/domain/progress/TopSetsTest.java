package com.pftapp.domain.progress;

import com.pftapp.domain.gym.LoggedExercise;
import com.pftapp.domain.gym.SessionType;
import com.pftapp.domain.gym.SetResult;
import com.pftapp.domain.gym.Workout;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.OptionalDouble;
import java.util.OptionalInt;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class TopSetsTest {

    private static final LocalDate MONDAY = LocalDate.of(2026, 11, 23);

    private final TopSets topSets = new TopSets();

    private static LoggedExercise exercise(String id, SetResult... sets) {
        return new LoggedExercise(id, Optional.empty(), false, OptionalInt.empty(), List.of(sets));
    }

    private static Workout workout(LocalDate date, LoggedExercise... exercises) {
        return new Workout(UUID.randomUUID(), date, Optional.of(SessionType.UPPER), Instant.parse("2026-11-01T00:00:00Z"),
                false, false, List.of(exercises));
    }

    private static SetResult set(double kg, int reps) {
        return SetResult.of(kg, reps);
    }

    @Test
    @DisplayName("PROG-03d: the best set is the heaviest, then the most reps at that weight")
    void bestSet() {
        List<Workout> week = List.of(workout(MONDAY, exercise("bench", set(80, 8), set(82.5, 5), set(82.5, 6), set(70, 12))));

        List<TopSet> sets = topSets.of(week, List.of());

        assertThat(sets).containsExactly(new TopSet("bench", OptionalDouble.of(82.5), 6, Trend.NEW));
    }

    @Test
    @DisplayName("PROG-03d: up to 3 exercises with the most sets that week, most first; skipped ones do not count")
    void threeWithMostSets() {
        LoggedExercise skipped = new LoggedExercise("curl", Optional.empty(), true, OptionalInt.empty(), List.of());
        List<Workout> week = List.of(
                workout(MONDAY, exercise("row", set(60, 10)), exercise("bench", set(80, 8), set(80, 8)), skipped),
                workout(MONDAY.plusDays(3), exercise("squat", set(100, 5), set(100, 5), set(100, 5)),
                        exercise("press", set(40, 8), set(40, 8)), exercise("bench", set(80, 8))));

        List<TopSet> sets = topSets.of(week, List.of());

        assertThat(sets).extracting(TopSet::exerciseId).containsExactly("bench", "squat", "press");
    }

    @Test
    @DisplayName("PROG-03d: the trend compares with the best set of the latest earlier week it was done")
    void trend() {
        List<Workout> earlier = List.of(
                workout(MONDAY.minusWeeks(3), exercise("bench", set(90, 1)), exercise("squat", set(90, 1))),
                workout(MONDAY.minusWeeks(2), exercise("bench", set(80, 8)), exercise("squat", set(100, 5)),
                        exercise("press", set(40, 8))),
                workout(MONDAY.minusDays(3), exercise("press", set(40, 8))));
        List<Workout> week = List.of(workout(MONDAY,
                exercise("bench", set(80, 9), set(80, 9), set(80, 9)),
                exercise("squat", set(97.5, 8), set(97.5, 8)),
                exercise("press", set(40, 8))));

        List<TopSet> sets = topSets.of(week, earlier);

        assertThat(sets).extracting(TopSet::trend).containsExactly(Trend.UP, Trend.DOWN, Trend.SAME);
    }

    @Test
    @DisplayName("PROG-03d: body-weight exercises compare reps")
    void bodyweight() {
        List<Workout> earlier = List.of(workout(MONDAY.minusWeeks(1), exercise("pull-up", SetResult.bodyweight(8))));
        List<Workout> week = List.of(workout(MONDAY, exercise("pull-up", SetResult.bodyweight(7), SetResult.bodyweight(9))));

        List<TopSet> sets = topSets.of(week, earlier);

        assertThat(sets).containsExactly(new TopSet("pull-up", OptionalDouble.empty(), 9, Trend.UP));
    }
}
