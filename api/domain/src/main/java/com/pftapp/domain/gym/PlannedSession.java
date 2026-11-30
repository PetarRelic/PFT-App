package com.pftapp.domain.gym;

import java.util.ArrayList;
import java.util.List;

/** A session of the plan with its exercises in order (GYM-01b). Cardio sessions have none. */
public record PlannedSession(SessionType type, List<PlannedExercise> exercises) {

    public PlannedSession {
        exercises = List.copyOf(exercises);
    }

    PlannedSession withSets(int position, int sets) {
        List<PlannedExercise> changed = new ArrayList<>(exercises);
        changed.replaceAll(planned -> planned.position() == position ? planned.withSets(sets) : planned);
        return new PlannedSession(type, changed);
    }
}
