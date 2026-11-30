package com.pftapp.domain.gym;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;

import static com.pftapp.domain.gym.WorkoutFixtures.logged;
import static com.pftapp.domain.gym.WorkoutFixtures.skipped;
import static com.pftapp.domain.gym.WorkoutFixtures.workout;
import static org.assertj.core.api.Assertions.assertThat;

class ExerciseHistoryTest {

    private static final LocalDate MONDAY = LocalDate.of(2026, 11, 30);
    private static final String SQUAT = "barbell-back-squat";

    @Test
    @DisplayName("GYM-03g, decision 7: a late workout counts for progression in the order of its session date")
    void lateCounts() {
        Workout onTime = workout(MONDAY.plusDays(2), logged(SQUAT, 60, 12, 11));
        Workout late = workout(MONDAY, logged(SQUAT, 60, 12, 12)).markedAs(true, false);

        ExerciseHistory history = new ExerciseHistory(List.of(onTime, late));

        assertThat(history.counted(SQUAT)).extracting(ExerciseSession::date).containsExactly(MONDAY, MONDAY.plusDays(2));
        assertThat(history.lastResult(SQUAT).orElseThrow().date()).isEqualTo(MONDAY.plusDays(2));
    }

    @Test
    @DisplayName("GYM-04g: deload workouts are history but do not count for progression")
    void gym04g() {
        Workout deload = workout(MONDAY, logged(SQUAT, 50, 8, 8)).markedAs(false, true);

        ExerciseHistory history = new ExerciseHistory(List.of(deload));

        assertThat(history.counted(SQUAT)).isEmpty();
        assertThat(history.lastResult(SQUAT)).isPresent();
    }

    @Test
    @DisplayName("GYM-03b: a skipped exercise is neither progression nor last result")
    void gym03b() {
        ExerciseHistory history = new ExerciseHistory(List.of(
                workout(MONDAY, logged(SQUAT, 60, 10, 10)),
                workout(MONDAY.plusDays(3), skipped(SQUAT))));

        assertThat(history.counted(SQUAT)).hasSize(1);
        assertThat(history.lastResult(SQUAT).orElseThrow().date()).isEqualTo(MONDAY);
    }

    @Test
    @DisplayName("GYM-07f: sessions are ordered by date and can be limited to after a day")
    void orderAndAfter() {
        ExerciseHistory history = new ExerciseHistory(List.of(
                workout(MONDAY.plusDays(7), logged(SQUAT, 65, 8, 8)),
                workout(MONDAY, logged(SQUAT, 60, 12, 12))));

        assertThat(history.counted(SQUAT)).extracting(ExerciseSession::date).containsExactly(MONDAY, MONDAY.plusDays(7));
        assertThat(history.countedBetween(SQUAT, MONDAY, MONDAY.plusDays(8))).extracting(ExerciseSession::date)
                .containsExactly(MONDAY.plusDays(7));
        assertThat(history.exerciseIds()).containsExactly(SQUAT);
        assertThat(history.counted("unknown")).isEmpty();
    }
}
