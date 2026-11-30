package com.pftapp.application.gym;

import com.pftapp.application.account.UserId;
import com.pftapp.domain.gym.Workout;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Port: logged workouts (DAT-4). */
public interface WorkoutStore {

    /** WRK-6: who logged a workout id, whoever that is. */
    Optional<UserId> ownerOf(UUID workoutId);

    Optional<Workout> find(UserId userId, UUID workoutId);

    List<Workout> all(UserId userId);

    /** WRK-1: create or replace by id. */
    void save(UserId userId, Workout workout);
}
