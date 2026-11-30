package com.pftapp.application.gym;

import com.pftapp.application.account.UserId;
import com.pftapp.domain.gym.Workout;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

/** Reads the caller's workouts (GYM-03h, GYM-07d, WRK-6). */
public class GetWorkouts {

    private static final Comparator<Workout> OLDEST_FIRST =
            Comparator.comparing(Workout::date).thenComparing(Workout::finishedAt);

    private final GymData data;
    private final WorkoutStore workouts;

    public GetWorkouts(GymData data, WorkoutStore workouts) {
        this.data = data;
        this.workouts = workouts;
    }

    public Workout one(UserId userId, UUID workoutId) {
        data.requireAccount(userId);
        return workouts.find(userId, workoutId).orElseThrow(WorkoutNotFoundException::new);
    }

    /** Workouts from one day to another, both included, oldest first. */
    public List<Workout> between(UserId userId, LocalDate from, LocalDate to) {
        data.requireAccount(userId);
        return workouts.all(userId).stream()
                .filter(workout -> !workout.date().isBefore(from) && !workout.date().isAfter(to))
                .sorted(OLDEST_FIRST)
                .toList();
    }

    /** GYM-07d: the latest workouts, newest first, to copy one. */
    public List<Workout> recent(UserId userId, int limit) {
        data.requireAccount(userId);
        return workouts.all(userId).stream().sorted(OLDEST_FIRST.reversed()).limit(limit).toList();
    }
}
