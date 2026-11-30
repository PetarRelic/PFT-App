package com.pftapp.domain.gym;

import java.util.OptionalDouble;

/** One logged set: the weight (none for body-weight exercises) and the reps done (GYM-03f). */
public record SetResult(OptionalDouble loadKg, int reps) {

    public static SetResult of(double loadKg, int reps) {
        return new SetResult(OptionalDouble.of(loadKg), reps);
    }

    public static SetResult bodyweight(int reps) {
        return new SetResult(OptionalDouble.empty(), reps);
    }
}
