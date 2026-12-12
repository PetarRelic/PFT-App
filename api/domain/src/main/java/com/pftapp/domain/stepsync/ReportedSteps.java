package com.pftapp.domain.stepsync;

import com.pftapp.domain.progress.LogField;

import java.util.OptionalInt;

/** SYNC-09: a step count sent by a phone, rounded to whole steps and kept within the day's range (LOG-2). */
public final class ReportedSteps {

    private ReportedSteps() {
    }

    /** The whole steps to save, or empty when the value is not allowed. */
    public static OptionalInt toWholeSteps(double reported) {
        if (!Double.isFinite(reported)) {
            return OptionalInt.empty();
        }
        long whole = Math.round(reported);
        boolean allowed = whole >= LogField.STEPS.min() && whole <= LogField.STEPS.max();
        return allowed ? OptionalInt.of((int) whole) : OptionalInt.empty();
    }
}
