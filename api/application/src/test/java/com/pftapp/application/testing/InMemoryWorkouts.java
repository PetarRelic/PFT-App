package com.pftapp.application.testing;

import com.pftapp.application.account.UserId;
import com.pftapp.application.gym.WorkoutStore;
import com.pftapp.domain.gym.Workout;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

public class InMemoryWorkouts implements WorkoutStore {

    private record Owned(UserId owner, Workout workout) {
    }

    private final Map<UUID, Owned> workouts = new LinkedHashMap<>();

    @Override
    public Optional<UserId> ownerOf(UUID workoutId) {
        return Optional.ofNullable(workouts.get(workoutId)).map(Owned::owner);
    }

    @Override
    public Optional<Workout> find(UserId userId, UUID workoutId) {
        return Optional.ofNullable(workouts.get(workoutId)).filter(owned -> owned.owner().equals(userId)).map(Owned::workout);
    }

    @Override
    public List<Workout> all(UserId userId) {
        return workouts.values().stream().filter(owned -> owned.owner().equals(userId)).map(Owned::workout).toList();
    }

    @Override
    public void save(UserId userId, Workout workout) {
        workouts.put(workout.id(), new Owned(userId, workout));
    }

    public int count() {
        return workouts.size();
    }
}
