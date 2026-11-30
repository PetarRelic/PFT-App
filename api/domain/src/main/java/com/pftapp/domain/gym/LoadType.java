package com.pftapp.domain.gym;

/** What the user lifts. It sets the smallest weight step (GYM-04b) and whether there is a weight at all (GYM-03f). */
public enum LoadType {
    BARBELL(2.5),
    MACHINE(2.5),
    DUMBBELL(1.0),
    CABLE(1.0),
    BODYWEIGHT(0);

    private final double stepKg;

    LoadType(double stepKg) {
        this.stepKg = stepKg;
    }

    double stepKg() {
        return stepKg;
    }
}
