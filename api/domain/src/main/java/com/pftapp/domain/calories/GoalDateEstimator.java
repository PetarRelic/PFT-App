package com.pftapp.domain.calories;

import com.pftapp.domain.profile.Profile;

import java.time.LocalDate;
import java.util.Optional;

/** CAL-6: the day the goal weight is reached at the expected weekly loss. */
public class GoalDateEstimator {

    public Optional<LocalDate> estimate(Profile profile, CalorieTarget target, LocalDate today) {
        double weeklyLossKg = target.exactWeeklyLossKg();
        if (profile.goalWeightKg().isEmpty() || weeklyLossKg <= 0) {
            return Optional.empty();
        }
        double kgToLose = profile.weightKg() - profile.goalWeightKg().getAsDouble();
        double weeks = kgToLose / weeklyLossKg;
        long days = (long) Math.ceil(weeks * Energy.DAYS_PER_WEEK);
        return Optional.of(today.plusDays(days));
    }
}
