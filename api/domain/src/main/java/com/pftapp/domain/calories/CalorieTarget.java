package com.pftapp.domain.calories;

import com.pftapp.domain.Rounding;

import java.util.EnumSet;
import java.util.Set;

/**
 * Result of CAL-1 to CAL-5. Intermediate values keep full precision; {@link #targetKcal()} is the rounded target shown
 * to the user and used by the macro rules.
 */
public record CalorieTarget(double bmr, double tdee, double deficit, double unroundedTargetKcal, Set<CalorieFlag> flags) {

    public CalorieTarget {
        flags = flags.isEmpty() ? Set.of() : Set.copyOf(EnumSet.copyOf(flags));
    }

    public int targetKcal() {
        return Rounding.toNearestTen(unroundedTargetKcal);
    }

    /** CAL-5, unrounded: uses the deficit actually applied after the cap and floor. */
    public double exactWeeklyLossKg() {
        return Energy.weeklyKgFromDailyKcal(tdee - unroundedTargetKcal);
    }

    /** CAL-5 as shown to the user, rounded to 0.01 kg. */
    public double expectedWeeklyLossKg() {
        return Rounding.toHundredths(exactWeeklyLossKg());
    }
}
