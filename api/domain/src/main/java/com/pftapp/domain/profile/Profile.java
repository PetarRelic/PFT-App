package com.pftapp.domain.profile;

import java.util.EnumSet;
import java.util.Objects;
import java.util.OptionalDouble;
import java.util.Set;

/** The user's answers from onboarding, in metric units. Check it with {@link ProfileValidator} before planning. */
public record Profile(
        Sex sex,
        int age,
        double heightCm,
        double weightKg,
        ActivityLevel activityLevel,
        Experience experience,
        int daysPerWeek,
        int sessionMinutes,
        OptionalDouble goalWeightKg,
        Set<HealthCondition> healthConditions) {

    private static final double CM_PER_METRE = 100.0;

    public Profile {
        Objects.requireNonNull(sex, "sex");
        Objects.requireNonNull(activityLevel, "activityLevel");
        Objects.requireNonNull(experience, "experience");
        Objects.requireNonNull(goalWeightKg, "goalWeightKg");
        healthConditions = healthConditions.isEmpty()
                ? Set.of()
                : Set.copyOf(EnumSet.copyOf(healthConditions));
    }

    public double bmi() {
        return bmiAt(weightKg);
    }

    public double bmiAt(double someWeightKg) {
        double heightM = heightCm / CM_PER_METRE;
        return someWeightKg / (heightM * heightM);
    }
}
