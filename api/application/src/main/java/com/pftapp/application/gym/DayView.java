package com.pftapp.application.gym;

import com.pftapp.domain.gym.Workout;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

/** One day of the week: the planned session, if any, and the workouts logged on it. */
public record DayView(LocalDate date, DayStatus status, Optional<SessionView> session, List<Workout> workouts) {

    public DayView {
        workouts = List.copyOf(workouts);
    }
}
