package com.pftapp.application.meals;

import com.pftapp.domain.food.Suggestions;

import java.util.Map;

/** SUG-3 to SUG-6, with the prep time of each suggested recipe (RCP-1). */
public record MealSuggestionsView(Suggestions suggestions, Map<String, Integer> prepMinutes) {

    public MealSuggestionsView {
        prepMinutes = Map.copyOf(prepMinutes);
    }
}
