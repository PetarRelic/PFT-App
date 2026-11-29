package com.pftapp.domain.calories;

import com.pftapp.domain.profile.Profile;

import java.util.EnumSet;
import java.util.Set;

/** Daily calorie target: rules CAL-1 to CAL-5. */
public class CalorieCalculator {

    private static final double MAX_DEFICIT_SHARE_OF_TDEE = 0.25;

    public CalorieTarget calculate(Profile profile, Pace pace) {
        double bmr = basalMetabolicRate(profile);
        double tdee = bmr * profile.activityLevel().tdeeMultiplier();
        double requestedDeficit = Energy.dailyKcalFromWeeklyKg(pace.weeklyLossKg(profile.weightKg()));
        double maxDeficit = MAX_DEFICIT_SHARE_OF_TDEE * tdee;
        double deficit = Math.min(requestedDeficit, maxDeficit);
        double floor = profile.sex().calorieFloorKcal();
        double target = Math.max(tdee - deficit, floor);

        Set<CalorieFlag> flags = EnumSet.noneOf(CalorieFlag.class);
        if (requestedDeficit > maxDeficit) {
            flags.add(CalorieFlag.PACE_CAPPED);
        }
        if (tdee - deficit < floor) {
            flags.add(CalorieFlag.FLOOR_APPLIED);
        }
        return new CalorieTarget(bmr, tdee, deficit, target, flags);
    }

    /** CAL-1 Mifflin-St Jeor. */
    private static double basalMetabolicRate(Profile profile) {
        return 10 * profile.weightKg() + 6.25 * profile.heightCm() - 5 * profile.age() + profile.sex().bmrConstant();
    }
}
