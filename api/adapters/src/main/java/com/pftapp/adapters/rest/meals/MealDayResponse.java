package com.pftapp.adapters.rest.meals;

import com.pftapp.application.meals.DayKind;
import com.pftapp.application.meals.MealDayView;
import com.pftapp.domain.food.MealType;

import java.time.LocalDate;
import java.util.List;

/** UI-6: one day of the Meals screen. */
record MealDayResponse(LocalDate date, LocalDate today, DayKind dayKind, DayTargetResponse target, List<MealType> slots,
                       DayIntakeResponse planned, MacrosResponse eaten, List<FoodEntryResponse> entries,
                       boolean filledFromTemplate, boolean hasTemplate, FilterSummaryResponse filters) {

    static MealDayResponse from(MealDayView day) {
        return new MealDayResponse(day.date(), day.today(), day.dayKind(), DayTargetResponse.from(day.target()),
                day.slots(), DayIntakeResponse.from(day.intake()), MacrosResponse.from(day.eaten()),
                day.entries().stream().map(FoodEntryResponse::from).toList(), day.filledFromTemplate(),
                day.hasTemplate(), FilterSummaryResponse.from(day.filters()));
    }
}
