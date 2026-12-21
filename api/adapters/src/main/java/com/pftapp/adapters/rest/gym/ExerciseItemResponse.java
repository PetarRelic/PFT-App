package com.pftapp.adapters.rest.gym;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.pftapp.application.gym.ExerciseItem;
import com.pftapp.domain.gym.MuscleGroup;

import java.util.List;

/** One exercise to pick (GYM-07b); own exercises have no main muscle, so the field is left out (HOW-2a). */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ExerciseItemResponse(String id, String nameEn, String nameSr, boolean bodyweight, boolean own,
                                   MuscleGroup primaryMuscle, List<MuscleGroup> secondaryMuscles) {

    static ExerciseItemResponse from(ExerciseItem item) {
        return new ExerciseItemResponse(item.id(), item.nameEn(), item.nameSr(), item.bodyweight(), item.own(),
                item.primaryMuscle(), item.secondaryMuscles());
    }
}
