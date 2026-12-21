package com.pftapp.adapters.rest.gym;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.pftapp.application.gym.ExerciseView;
import com.pftapp.domain.gym.MuscleGroup;
import com.pftapp.domain.gym.Prescription;

import java.util.List;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record PlannedExerciseResponse(int position, String exerciseId, String nameEn, String nameSr, boolean bodyweight,
                                      MuscleGroup primaryMuscle, List<MuscleGroup> secondaryMuscles,
                                      int sets, int repsMin, int repsMax, int rirMin, int rirMax, int restMinSeconds,
                                      int restMaxSeconds, SuggestionResponse suggestion,
                                      ExerciseResultResponse lastResult) {

    static PlannedExerciseResponse from(ExerciseView view) {
        Prescription prescription = view.prescription();
        return new PlannedExerciseResponse(view.position(), view.exerciseId(), view.nameEn(), view.nameSr(), view.bodyweight(),
                view.primaryMuscle(), view.secondaryMuscles(),
                prescription.sets(), prescription.repsMin(), prescription.repsMax(), prescription.rirMin(),
                prescription.rirMax(), prescription.restMinSeconds(), prescription.restMaxSeconds(),
                SuggestionResponse.from(view.suggestion()),
                view.lastResult().map(ExerciseResultResponse::from).orElse(null));
    }
}
