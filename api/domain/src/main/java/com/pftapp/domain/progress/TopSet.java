package com.pftapp.domain.progress;

import java.util.OptionalDouble;

/** The best set of one exercise in a week (PROG-03d). Body-weight exercises have no weight. */
public record TopSet(String exerciseId, OptionalDouble loadKg, int reps, Trend trend) {
}
