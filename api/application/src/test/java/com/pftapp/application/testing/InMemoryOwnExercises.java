package com.pftapp.application.testing;

import com.pftapp.application.account.UserId;
import com.pftapp.application.gym.OwnExercise;
import com.pftapp.application.gym.OwnExerciseStore;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class InMemoryOwnExercises implements OwnExerciseStore {

    private final Map<UserId, List<OwnExercise>> exercises = new HashMap<>();

    @Override
    public List<OwnExercise> all(UserId userId) {
        return List.copyOf(exercises.getOrDefault(userId, List.of()));
    }

    @Override
    public void save(UserId userId, OwnExercise exercise) {
        exercises.computeIfAbsent(userId, id -> new ArrayList<>()).add(exercise);
    }
}
