package com.pftapp.domain.gym;

import java.util.List;
import java.util.OptionalDouble;

/** The suggested weight (none the first time and for body-weight exercises) and target reps per set (GYM-04a). */
public record Suggestion(OptionalDouble loadKg, List<Integer> targetReps, SuggestionReason reason) {

    public Suggestion {
        targetReps = List.copyOf(targetReps);
    }
}
