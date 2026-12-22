package com.pftapp.domain.progress;

import com.pftapp.domain.Rounding;

import java.time.LocalDate;
import java.util.OptionalDouble;
import java.util.OptionalInt;

/** One day's weight, waist, steps and last night's sleep (PROG-01, PROG-05a, LOG-1, LOG-2, SLP-01). Each value is optional. */
public record DayLog(LocalDate date, OptionalDouble weightKg, OptionalDouble waistCm, OptionalInt steps, Sleep sleep) {

    public static DayLog emptyOn(LocalDate date) {
        return new DayLog(date, OptionalDouble.empty(), OptionalDouble.empty(), OptionalInt.empty(), Sleep.NOT_LOGGED);
    }

    public boolean isEmpty() {
        return weightKg.isEmpty() && waistCm.isEmpty() && steps.isEmpty() && !sleep.isLogged();
    }

    /** PROG-01a, PROG-05a, SLP-01c: weight and waist are kept to 0.1, hours slept to a quarter. */
    public DayLog rounded() {
        return new DayLog(date, toTenths(weightKg), toTenths(waistCm), steps, sleep.rounded());
    }

    /** The same day with only the weight changed (LOG-3, LOG-4). */
    public DayLog withWeight(double kg) {
        return new DayLog(date, OptionalDouble.of(kg), waistCm, steps, sleep);
    }

    /** The same day with only the steps changed (SYNC-08). */
    public DayLog withSteps(int count) {
        return new DayLog(date, weightKg, waistCm, OptionalInt.of(count), sleep);
    }

    /** The same day with only the sleep changed. */
    public DayLog withSleep(Sleep newSleep) {
        return new DayLog(date, weightKg, waistCm, steps, newSleep);
    }

    /** LOG-6: the values the change has, and this day's others. */
    public DayLog changedBy(DayLog change) {
        return new DayLog(date,
                change.weightKg.isPresent() ? change.weightKg : weightKg,
                change.waistCm.isPresent() ? change.waistCm : waistCm,
                change.steps.isPresent() ? change.steps : steps,
                sleep.changedBy(change.sleep));
    }

    private static OptionalDouble toTenths(OptionalDouble value) {
        return value.isPresent() ? OptionalDouble.of(Rounding.toTenths(value.getAsDouble())) : value;
    }
}
