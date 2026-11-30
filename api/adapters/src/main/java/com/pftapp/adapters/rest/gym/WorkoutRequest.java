package com.pftapp.adapters.rest.gym;

import com.pftapp.adapters.rest.RequiredFields;
import com.pftapp.domain.gym.SessionType;
import com.pftapp.domain.gym.Workout;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** GYM-03, GYM-07e. Late and deload are decided by the server. */
public record WorkoutRequest(LocalDate date, SessionType sessionType, Instant finishedAt, List<LoggedExerciseDto> exercises) {

    Workout toDomain(UUID id) {
        RequiredFields required = new RequiredFields().check(date, "date").check(finishedAt, "finishedAt")
                .check(exercises, "exercises");
        if (exercises != null) {
            for (int i = 0; i < exercises.size(); i++) {
                String prefix = "exercises[" + i + "]";
                required.check(exercises.get(i), prefix);
                if (exercises.get(i) != null) {
                    exercises.get(i).checkRequired(required, prefix);
                }
            }
        }
        required.throwIfMissing();
        return new Workout(id, date, Optional.ofNullable(sessionType), finishedAt, false, false,
                exercises.stream().map(LoggedExerciseDto::toDomain).toList());
    }
}
