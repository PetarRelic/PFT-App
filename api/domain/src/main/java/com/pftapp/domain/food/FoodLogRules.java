package com.pftapp.domain.food;

/** DAY-7 and PROG-03e. */
public final class FoodLogRules {

    private static final double LOGGED_SHARE = 0.5;
    private static final double ON_TARGET_RANGE = 0.10;

    private FoodLogRules() {
    }

    /** DAY-7: eaten entries add up to at least half of the day's target. */
    public static boolean isLogged(double eatenKcal, double targetKcal) {
        return eatenKcal >= LOGGED_SHARE * targetKcal;
    }

    /** PROG-03e: eaten kcal within 10% of the day's target, either way. */
    public static boolean isOnTarget(double eatenKcal, double targetKcal) {
        return Math.abs(eatenKcal - targetKcal) <= ON_TARGET_RANGE * targetKcal;
    }
}
