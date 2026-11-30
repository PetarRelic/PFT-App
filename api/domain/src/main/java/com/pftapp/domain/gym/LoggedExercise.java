package com.pftapp.domain.gym;

import java.util.List;
import java.util.Optional;
import java.util.OptionalInt;

/**
 * One exercise of a logged workout (GYM-03). The exercise is a catalogue id or an own exercise id (GYM-07c);
 * the planned exercise is set when it was swapped in (GYM-05b).
 */
public record LoggedExercise(String exerciseId, Optional<String> plannedExerciseId, boolean skipped,
                             OptionalInt lastSetRir, List<SetResult> sets) {

    public LoggedExercise {
        sets = List.copyOf(sets);
    }

    ExerciseSession asSession(Workout workout) {
        return new ExerciseSession(workout.date(), sets, lastSetRir);
    }
}
