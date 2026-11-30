package com.pftapp.domain.progress;

import java.util.List;

/** The average weight of one week and how many weigh-ins it has (ADJ-1, ADJ-2). */
public record WeekWeights(double average, int weighIns) {

    /** ADJ-1. */
    static final int WEIGH_INS_NEEDED = 4;

    public static WeekWeights none() {
        return new WeekWeights(0, 0);
    }

    static WeekWeights of(List<Double> weights) {
        return weights.isEmpty()
                ? none()
                : new WeekWeights(weights.stream().mapToDouble(Double::doubleValue).average().orElseThrow(), weights.size());
    }

    public boolean isEnough() {
        return weighIns >= WEIGH_INS_NEEDED;
    }

    int missingWeighIns() {
        return Math.max(0, WEIGH_INS_NEEDED - weighIns);
    }
}
