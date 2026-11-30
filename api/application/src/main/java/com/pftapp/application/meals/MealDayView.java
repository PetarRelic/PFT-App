package com.pftapp.application.meals;

import com.pftapp.domain.food.DayIntake;
import com.pftapp.domain.food.DayTarget;
import com.pftapp.domain.food.MealType;

import java.time.LocalDate;
import java.util.List;

/**
 * The Meals screen for one day (UI-6): today for the DAY-3 window, targets, slots, totals and status, what was eaten,
 * and the entries.
 */
public record MealDayView(LocalDate date, LocalDate today, DayKind dayKind, DayTarget target, List<MealType> slots,
                          DayIntake intake, EatenTotals eaten, List<FoodEntry> entries, boolean filledFromTemplate,
                          boolean hasTemplate, FilterSummary filters) {

    public MealDayView {
        slots = List.copyOf(slots);
        entries = List.copyOf(entries);
    }
}
