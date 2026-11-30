package com.pftapp.domain.gym;

/** One exercise of a planned session, numbered from 1 (GYM-01b). */
public record PlannedExercise(int position, Exercise exercise, Prescription prescription) {

    PlannedExercise withSets(int sets) {
        return new PlannedExercise(position, exercise, prescription.withSets(sets));
    }
}
