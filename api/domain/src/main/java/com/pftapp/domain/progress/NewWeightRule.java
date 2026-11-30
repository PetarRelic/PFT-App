package com.pftapp.domain.progress;

import com.pftapp.domain.Rounding;

import java.util.OptionalDouble;

/** ADJ-6, CHK-7, CHK-8: when the week's average is 2 kg or more below the profile weight, CAL reruns with it. */
public class NewWeightRule {

    private static final double KILOS_BELOW = 2.0;

    public OptionalDouble newProfileWeight(double profileWeightKg, WeekWeights week, double goalWeightKg) {
        if (!week.isEnough()) {
            return OptionalDouble.empty();
        }
        double average = Rounding.toTenths(week.average());
        boolean farEnoughBelow = Rounding.toTenths(profileWeightKg - average) >= KILOS_BELOW;
        boolean aboveGoal = average > goalWeightKg;
        return farEnoughBelow && aboveGoal ? OptionalDouble.of(average) : OptionalDouble.empty();
    }
}
