package com.pftapp.domain.gym;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * A logged workout (GYM-03, GYM-07). The id comes from the browser (WRK-1). A planned workout has its session
 * type; an own workout has none. Late (GYM-03g) and deload (GYM-04g) are set by the server when it is saved.
 */
public record Workout(UUID id, LocalDate date, Optional<SessionType> sessionType, Instant finishedAt, boolean late,
                      boolean deload, List<LoggedExercise> exercises) {

    public Workout {
        exercises = List.copyOf(exercises);
    }

    public Workout markedAs(boolean isLate, boolean isDeload) {
        return new Workout(id, date, sessionType, finishedAt, isLate, isDeload, exercises);
    }

    public boolean isOwn() {
        return sessionType.isEmpty();
    }

    /** Late and deload workouts are history only (PRG-7, GYM-04g). */
    /** GYM-04g: deload workouts do not count; late ones do (GYM-03g, decision 7). */
    boolean countsForProgression() {
        return !deload;
    }
}
