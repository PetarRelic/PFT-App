package com.pftapp.domain.profile;

/** Daily life outside planned workouts, with its TDEE multiplier (CAL-2). */
public enum ActivityLevel {
    SEDENTARY(1.2),
    LIGHT(1.375),
    MODERATE(1.55),
    VERY(1.725),
    EXTRA(1.9);

    private final double tdeeMultiplier;

    ActivityLevel(double tdeeMultiplier) {
        this.tdeeMultiplier = tdeeMultiplier;
    }

    public double tdeeMultiplier() {
        return tdeeMultiplier;
    }
}
