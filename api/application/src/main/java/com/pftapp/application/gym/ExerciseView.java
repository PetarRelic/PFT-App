package com.pftapp.application.gym;

import com.pftapp.domain.gym.ExerciseSession;
import com.pftapp.domain.gym.Prescription;
import com.pftapp.domain.gym.Suggestion;

import java.util.Optional;

/** A planned exercise as the screens show it (GYM-01b, GYM-02a, GYM-03d, GYM-03e). */
public record ExerciseView(int position, String exerciseId, String nameEn, String nameSr, boolean bodyweight,
                           Prescription prescription, Suggestion suggestion, Optional<ExerciseSession> lastResult) {
}
