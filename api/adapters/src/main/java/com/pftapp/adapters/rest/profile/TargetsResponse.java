package com.pftapp.adapters.rest.profile;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.pftapp.domain.macros.DayMacros;
import com.pftapp.domain.macros.MacroPlan;
import com.pftapp.domain.onboarding.PlanTargets;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.Stream;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record TargetsResponse(
        int targetKcal,
        double expectedWeeklyLossKg,
        LocalDate goalDate,
        DayMacros trainingDay,
        DayMacros restDay,
        PerMeal perMeal,
        int fiberG,
        int waterMl,
        List<String> flags) {

    public record PerMeal(double kcal, double proteinG) {
    }

    public static TargetsResponse from(PlanTargets targets) {
        MacroPlan macros = targets.macros();
        List<String> flags = Stream.concat(
                        targets.calorieFlags().stream().map(Enum::name),
                        macros.flags().stream().map(Enum::name))
                .sorted()
                .toList();
        return new TargetsResponse(
                targets.targetKcal(),
                targets.expectedWeeklyLossKg(),
                targets.goalDate().orElse(null),
                macros.trainingDay(),
                macros.restDay(),
                new PerMeal(macros.perMeal().kcal(), macros.perMeal().proteinG()),
                macros.fiberG(),
                macros.waterMl(),
                flags);
    }
}
