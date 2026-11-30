package com.pftapp.domain.gym;

import com.pftapp.domain.onboarding.TrainingChoice;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/** Fills a session template's slots from the catalogue (SPL-4, GYM-01b, GYM-01d, GYM-01e). */
public final class SessionBuilder {

    private final ExerciseCatalogue catalogue;
    private final PrescriptionTable table;

    public SessionBuilder(ExerciseCatalogue catalogue, PrescriptionTable table) {
        this.catalogue = catalogue;
        this.table = table;
    }

    public PlannedSession build(SessionType type, TrainingChoice training) {
        List<Exercise> chosen = type.slots().stream()
                .map(slot -> choose(slot, type, training))
                .flatMap(Optional::stream)
                .limit(PrescriptionTable.exercisesPerSession(training.sessionMinutes()))
                .toList();

        List<PlannedExercise> planned = new ArrayList<>();
        for (int i = 0; i < chosen.size(); i++) {
            Exercise exercise = chosen.get(i);
            Prescription prescription = table.prescribe(training.experience(), exercise.kind(), i == 0);
            planned.add(new PlannedExercise(i + 1, exercise, prescription));
        }
        return new PlannedSession(type, planned);
    }

    /** All exercises for the same slot that the equipment allows, for a swap (GYM-05a). */
    public List<Exercise> alternatives(Exercise exercise, TrainingChoice training) {
        return catalogue.availableFor(exercise.slot(), training.equipment()).stream()
                .filter(option -> !option.equals(exercise))
                .toList();
    }

    private Optional<Exercise> choose(Slot slot, SessionType type, TrainingChoice training) {
        List<Exercise> options = catalogue.availableFor(slot, training.equipment());
        if (options.isEmpty()) {
            return Optional.empty();
        }
        return Optional.of(options.get(type.choiceIndex() % options.size()));
    }
}
