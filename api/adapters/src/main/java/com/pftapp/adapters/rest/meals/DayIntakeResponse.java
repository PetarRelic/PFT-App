package com.pftapp.adapters.rest.meals;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.pftapp.domain.food.DayIntake;
import com.pftapp.domain.food.IntakeStatus;

/** MEAL-6 to MEAL-8: everything in the day, planned and eaten, with its status. */
@JsonInclude(JsonInclude.Include.NON_NULL)
record DayIntakeResponse(int kcal, int proteinG, int fatG, int carbsG, IntakeStatus status, int kcalLeft, int kcalOver,
                         Integer proteinMissingG) {

    static DayIntakeResponse from(DayIntake intake) {
        return new DayIntakeResponse(intake.kcal(), intake.proteinG(), intake.fatG(), intake.carbsG(),
                intake.status().orElse(null), intake.kcalLeft(), intake.kcalOver(),
                intake.proteinMissingG().isPresent() ? intake.proteinMissingG().getAsInt() : null);
    }
}
