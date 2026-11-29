package com.pftapp.domain.onboarding;

import com.pftapp.domain.calories.CalorieFlag;
import com.pftapp.domain.macros.MacroPlan;

import java.time.LocalDate;
import java.util.Optional;
import java.util.Set;

/** What the summary, Today and Profile show (PRF-00e): calories, loss, goal date and macros. */
public record PlanTargets(
        int targetKcal,
        double expectedWeeklyLossKg,
        Optional<LocalDate> goalDate,
        Set<CalorieFlag> calorieFlags,
        MacroPlan macros) {

    public PlanTargets {
        calorieFlags = Set.copyOf(calorieFlags);
    }
}
