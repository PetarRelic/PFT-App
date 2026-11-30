package com.pftapp.adapters.rest.meals;

import com.pftapp.application.meals.MealSuggestionsView;
import com.pftapp.domain.food.MealType;
import com.pftapp.domain.food.SuggestedMeal;
import com.pftapp.domain.food.Suggestions;

import java.util.List;
import java.util.Map;

/** SUG-3 to SUG-6. */
record MealSuggestionsResponse(MealType mealType, List<SuggestedMealResponse> top, List<SuggestedMealResponse> all,
                               boolean noMatch, List<SuggestedMealResponse> closest, boolean dislikesRemovedSome) {

    static MealSuggestionsResponse from(MealType type, MealSuggestionsView view) {
        Suggestions s = view.suggestions();
        Map<String, Integer> minutes = view.prepMinutes();
        return new MealSuggestionsResponse(type, cards(s.top(), minutes), cards(s.all(), minutes), s.noMatch(),
                cards(s.closest(), minutes), s.dislikesRemovedSome());
    }

    private static List<SuggestedMealResponse> cards(List<SuggestedMeal> meals, Map<String, Integer> minutes) {
        return meals.stream().map(meal -> SuggestedMealResponse.from(meal, minutes)).toList();
    }
}
