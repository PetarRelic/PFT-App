package com.pftapp.application.gym;

import com.pftapp.application.account.UserId;

import java.util.List;

/** Port: the user's own exercises (GYM-07c), in the order they were added. */
public interface OwnExerciseStore {

    List<OwnExercise> all(UserId userId);

    void save(UserId userId, OwnExercise exercise);
}
