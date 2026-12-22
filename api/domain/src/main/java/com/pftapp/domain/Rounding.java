package com.pftapp.domain;

/** Rounding of final outputs (rules spec, scope and conventions). Compute with full precision, round only here. */
public final class Rounding {

    private Rounding() {
    }

    /** Calories round to the nearest 10 kcal. */
    public static int toNearestTen(double kcal) {
        return Math.toIntExact(Math.round(kcal / 10.0) * 10);
    }

    /** Grams round half away from zero (280.5 becomes 281). */
    public static int halfAwayFromZero(double value) {
        return (int) Math.signum(value) * Math.toIntExact(Math.round(Math.abs(value)));
    }

    public static double toTenths(double value) {
        return Math.round(value * 10) / 10.0;
    }

    public static double toQuarters(double value) {
        return Math.round(value * 4) / 4.0;
    }

    public static double toHundredths(double value) {
        return Math.round(value * 100) / 100.0;
    }
}
