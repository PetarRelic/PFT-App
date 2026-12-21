package com.pftapp.application.gym;

import com.pftapp.domain.gym.Exercise;
import com.pftapp.domain.gym.MuscleGroup;

import java.util.List;

/**
 * One exercise to pick in an own workout (GYM-07b, GYM-07c). Own exercises have the same name in both languages and no
 * muscles; catalogue exercises carry theirs for the how-to sheet (HOW-2a).
 */
public record ExerciseItem(String id, String nameEn, String nameSr, boolean bodyweight, boolean own,
                           MuscleGroup primaryMuscle, List<MuscleGroup> secondaryMuscles) {

    public ExerciseItem {
        secondaryMuscles = List.copyOf(secondaryMuscles);
    }

    static ExerciseItem of(Exercise exercise) {
        return new ExerciseItem(exercise.id(), exercise.nameEn(), exercise.nameSr(), exercise.isBodyweight(), false,
                exercise.primary(), exercise.secondaryInOrder());
    }

    static ExerciseItem own(String id, String name, boolean bodyweight) {
        return new ExerciseItem(id, name, name, bodyweight, true, null, List.of());
    }
}
