package com.pftapp.adapters.rest.gym;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.pftapp.domain.gym.SessionType;
import com.pftapp.domain.gym.Workout;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record WorkoutResponse(UUID id, LocalDate date, SessionType sessionType, Instant finishedAt, boolean late,
                              boolean deload, List<LoggedExerciseDto> exercises) {

    public static WorkoutResponse from(Workout workout) {
        return new WorkoutResponse(workout.id(), workout.date(), workout.sessionType().orElse(null), workout.finishedAt(),
                workout.late(), workout.deload(), workout.exercises().stream().map(LoggedExerciseDto::from).toList());
    }
}
