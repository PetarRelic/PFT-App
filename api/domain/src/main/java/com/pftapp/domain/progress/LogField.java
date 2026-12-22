package com.pftapp.domain.progress;

/** The values of a day's log and their allowed ranges, both ends included (PROG-01a, PROG-05a, LOG-2, SLP-01a). */
public enum LogField {
    WEIGHT(35, 300),
    WAIST(40, 200),
    STEPS(0, 100_000),
    SLEEP_HOURS(0, 16),
    SLEEP_QUALITY(1, 5);

    private final double min;
    private final double max;

    LogField(double min, double max) {
        this.min = min;
        this.max = max;
    }

    public double min() {
        return min;
    }

    public double max() {
        return max;
    }

    boolean allows(double value) {
        return value >= min && value <= max;
    }
}
