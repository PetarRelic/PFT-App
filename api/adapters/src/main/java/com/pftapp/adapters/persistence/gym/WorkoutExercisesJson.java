package com.pftapp.adapters.persistence.gym;

import com.pftapp.domain.gym.LoggedExercise;
import com.pftapp.domain.gym.SetResult;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

import java.util.List;
import java.util.Optional;
import java.util.OptionalDouble;
import java.util.OptionalInt;

/** The exercises column of the workout table (DAT-4): a JSON array of exercises with their sets. */
final class WorkoutExercisesJson {

    private static final JsonMapper JSON = JsonMapper.builder().build();
    private static final TypeReference<List<ExerciseRow>> ROWS = new TypeReference<>() {
    };

    private record SetRow(Double loadKg, int reps) {
    }

    private record ExerciseRow(String exerciseId, String plannedExerciseId, boolean skipped, Integer lastSetRir,
                               List<SetRow> sets) {
    }

    private WorkoutExercisesJson() {
    }

    static String write(List<LoggedExercise> exercises) {
        return JSON.writeValueAsString(exercises.stream().map(WorkoutExercisesJson::row).toList());
    }

    static List<LoggedExercise> read(String json) {
        return JSON.readValue(json, ROWS).stream().map(WorkoutExercisesJson::exercise).toList();
    }

    private static ExerciseRow row(LoggedExercise exercise) {
        List<SetRow> sets = exercise.sets().stream()
                .map(set -> new SetRow(set.loadKg().isPresent() ? set.loadKg().getAsDouble() : null, set.reps()))
                .toList();
        Integer rir = exercise.lastSetRir().isPresent() ? exercise.lastSetRir().getAsInt() : null;
        return new ExerciseRow(exercise.exerciseId(), exercise.plannedExerciseId().orElse(null), exercise.skipped(), rir, sets);
    }

    private static LoggedExercise exercise(ExerciseRow row) {
        List<SetResult> sets = row.sets().stream()
                .map(set -> new SetResult(set.loadKg() == null ? OptionalDouble.empty() : OptionalDouble.of(set.loadKg()),
                        set.reps()))
                .toList();
        OptionalInt rir = row.lastSetRir() == null ? OptionalInt.empty() : OptionalInt.of(row.lastSetRir());
        return new LoggedExercise(row.exerciseId(), Optional.ofNullable(row.plannedExerciseId()), row.skipped(), rir, sets);
    }
}
