package com.pftapp.domain.macros;

import com.pftapp.domain.profile.Sex;

import java.util.Objects;

/**
 * Inputs to the macro rules.
 *
 * @param targetKcal          the rounded daily calorie target from the CAL rules
 * @param trainingDaysPerWeek gym days, used by the low-carb shift (MAC-9)
 * @param mealsPerDay         meal slots, 3 to 5 (MAC-6)
 */
public record MacroInput(
        int targetKcal,
        Sex sex,
        double heightCm,
        double weightKg,
        CarbStyle carbStyle,
        int trainingDaysPerWeek,
        int mealsPerDay) {

    private static final int MIN_MEALS = 3;
    private static final int MAX_MEALS = 5;
    private static final int DAYS_PER_WEEK = 7;

    public MacroInput {
        Objects.requireNonNull(sex, "sex");
        Objects.requireNonNull(carbStyle, "carbStyle");
        requireBetween("mealsPerDay", mealsPerDay, MIN_MEALS, MAX_MEALS);
        requireBetween("trainingDaysPerWeek", trainingDaysPerWeek, 1, DAYS_PER_WEEK - 1);
    }

    public int restDaysPerWeek() {
        return DAYS_PER_WEEK - trainingDaysPerWeek;
    }

    private static void requireBetween(String name, int value, int min, int max) {
        if (value < min || value > max) {
            throw new IllegalArgumentException(name + " must be " + min + " to " + max + " but was " + value);
        }
    }
}
