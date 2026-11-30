package com.pftapp.domain.gym;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.OptionalInt;
import java.util.UUID;

/** Workouts for tests: one exercise, every set at the same weight. */
final class WorkoutFixtures {

    static final ZoneId BELGRADE = ZoneId.of("Europe/Belgrade");

    private WorkoutFixtures() {
    }

    static Instant eveningOf(LocalDate date) {
        return date.atTime(20, 0).atZone(BELGRADE).toInstant();
    }

    static LoggedExercise logged(String exerciseId, double loadKg, int... reps) {
        List<SetResult> sets = Arrays.stream(reps).mapToObj(rep -> SetResult.of(loadKg, rep)).toList();
        return new LoggedExercise(exerciseId, Optional.empty(), false, OptionalInt.empty(), sets);
    }

    static LoggedExercise skipped(String exerciseId) {
        return new LoggedExercise(exerciseId, Optional.empty(), true, OptionalInt.empty(), List.of());
    }

    static Workout workout(LocalDate date, LoggedExercise... exercises) {
        return new Workout(UUID.randomUUID(), date, Optional.of(SessionType.UPPER), eveningOf(date), false, false,
                List.of(exercises));
    }
}
