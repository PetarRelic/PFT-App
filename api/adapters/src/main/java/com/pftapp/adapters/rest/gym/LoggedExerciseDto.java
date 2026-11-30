package com.pftapp.adapters.rest.gym;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.pftapp.adapters.rest.RequiredFields;
import com.pftapp.domain.gym.LoggedExercise;

import java.util.List;
import java.util.Optional;
import java.util.OptionalInt;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record LoggedExerciseDto(String exerciseId, String plannedExerciseId, Boolean skipped, Integer lastSetRir,
                                List<SetDto> sets) {

    static LoggedExerciseDto from(LoggedExercise exercise) {
        return new LoggedExerciseDto(exercise.exerciseId(), exercise.plannedExerciseId().orElse(null), exercise.skipped(),
                exercise.lastSetRir().isPresent() ? exercise.lastSetRir().getAsInt() : null,
                exercise.sets().stream().map(SetDto::from).toList());
    }

    void checkRequired(RequiredFields required, String prefix) {
        required.check(exerciseId, prefix + ".exerciseId").check(skipped, prefix + ".skipped").check(sets, prefix + ".sets");
        if (sets != null) {
            for (int i = 0; i < sets.size(); i++) {
                required.check(sets.get(i), prefix + ".sets[" + i + "]");
                if (sets.get(i) != null) {
                    required.check(sets.get(i).reps(), prefix + ".sets[" + i + "].reps");
                }
            }
        }
    }

    LoggedExercise toDomain() {
        return new LoggedExercise(exerciseId, Optional.ofNullable(plannedExerciseId), skipped,
                lastSetRir == null ? OptionalInt.empty() : OptionalInt.of(lastSetRir),
                sets.stream().map(SetDto::toDomain).toList());
    }
}
