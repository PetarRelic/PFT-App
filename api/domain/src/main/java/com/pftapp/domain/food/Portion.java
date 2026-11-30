package com.pftapp.domain.food;

/** MEAL-4 and DAY-1: servings from 0.5 to 2.0 in steps of 0.25; single foods from 1 to 2,000 g. */
public final class Portion {

    public static final double MIN_SERVINGS = 0.5;
    public static final double MAX_SERVINGS = 2.0;
    private static final double STEP = 0.25;
    public static final double MIN_GRAMS = 1;
    public static final double MAX_GRAMS = 2000;

    private Portion() {
    }

    public static boolean isValid(double servings) {
        double steps = servings / STEP;
        return servings >= MIN_SERVINGS && servings <= MAX_SERVINGS && Math.abs(steps - Math.rint(steps)) < 1e-9;
    }

    public static boolean isValidGrams(double grams) {
        return grams >= MIN_GRAMS && grams <= MAX_GRAMS;
    }
}
