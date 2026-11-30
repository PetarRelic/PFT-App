package com.pftapp.domain.gym;

import java.util.Optional;

/** Finds the catalogue exercises and the user's own exercises (GYM-07c) by id. */
@FunctionalInterface
public interface ExerciseDirectory {

    Optional<ExerciseInfo> find(String exerciseId);
}
