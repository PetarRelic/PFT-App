package com.pftapp.domain.food;

import java.util.List;

/** Everything SUG-3 to SUG-6 need: the meals, the filter, the meal type and the day so far. */
public record SuggestionRequest(List<MealOption> meals, MealFilter filter, MealType type, DayTarget target,
                                int mealsPerDay, Nutrients dayTotal, boolean dayEmpty) {

    public SuggestionRequest {
        meals = List.copyOf(meals);
    }
}
