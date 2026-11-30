package com.pftapp.adapters.rest.gym;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.pftapp.application.gym.DayStatus;
import com.pftapp.application.gym.DayView;

import java.time.LocalDate;
import java.util.List;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record PlanDayResponse(LocalDate date, DayStatus status, PlannedSessionResponse session,
                              List<WorkoutResponse> workouts) {

    static PlanDayResponse from(DayView day) {
        return new PlanDayResponse(day.date(), day.status(), day.session().map(PlannedSessionResponse::from).orElse(null),
                day.workouts().stream().map(WorkoutResponse::from).toList());
    }
}
