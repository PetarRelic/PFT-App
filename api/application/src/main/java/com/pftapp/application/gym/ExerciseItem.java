package com.pftapp.application.gym;

/** One exercise to pick in an own workout (GYM-07b, GYM-07c). Own exercises have the same name in both languages. */
public record ExerciseItem(String id, String nameEn, String nameSr, boolean bodyweight, boolean own) {
}
