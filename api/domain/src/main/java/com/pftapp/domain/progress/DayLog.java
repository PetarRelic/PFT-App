package com.pftapp.domain.progress;

import com.pftapp.domain.Rounding;

import java.time.LocalDate;
import java.util.OptionalDouble;
import java.util.OptionalInt;

/** One day's weight, waist and steps (PROG-01, PROG-05a, LOG-1, LOG-2). Each value is optional. */
public record DayLog(LocalDate date, OptionalDouble weightKg, OptionalDouble waistCm, OptionalInt steps) {

    public static DayLog emptyOn(LocalDate date) {
        return new DayLog(date, OptionalDouble.empty(), OptionalDouble.empty(), OptionalInt.empty());
    }

    public boolean isEmpty() {
        return weightKg.isEmpty() && waistCm.isEmpty() && steps.isEmpty();
    }

    /** PROG-01a, PROG-05a: weight and waist are kept to 0.1. */
    public DayLog rounded() {
        return new DayLog(date, toTenths(weightKg), toTenths(waistCm), steps);
    }

    /** The same day with only the weight changed (LOG-3, LOG-4). */
    public DayLog withWeight(double kg) {
        return new DayLog(date, OptionalDouble.of(kg), waistCm, steps);
    }

    private static OptionalDouble toTenths(OptionalDouble value) {
        return value.isPresent() ? OptionalDouble.of(Rounding.toTenths(value.getAsDouble())) : value;
    }
}
