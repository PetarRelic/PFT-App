package com.pftapp.domain.calories;

/** Weekly weight loss the user picks, as a percentage of body weight (CAL-3). */
public enum Pace {
    HALF_PERCENT(0.5),
    THREE_QUARTERS_PERCENT(0.75),
    ONE_PERCENT(1.0);

    private final double percentOfBodyWeight;

    Pace(double percentOfBodyWeight) {
        this.percentOfBodyWeight = percentOfBodyWeight;
    }

    public double weeklyLossKg(double weightKg) {
        return percentOfBodyWeight / 100 * weightKg;
    }
}
