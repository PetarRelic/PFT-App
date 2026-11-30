package com.pftapp.application.meals;

import com.pftapp.domain.food.Food;
import com.pftapp.domain.onboarding.Allergen;
import com.pftapp.domain.onboarding.DietType;
import com.pftapp.domain.onboarding.FoodGroup;

import java.util.List;
import java.util.Set;

/** PRF-04j: what the suggestions leave out, with disliked foods and exceptions by name. */
public record FilterSummary(DietType dietType, Set<Allergen> allergies, Set<FoodGroup> dislikedGroups,
                            List<Food> dislikedFoods, List<Food> exceptions) {

    public FilterSummary {
        allergies = Set.copyOf(allergies);
        dislikedGroups = Set.copyOf(dislikedGroups);
        dislikedFoods = List.copyOf(dislikedFoods);
        exceptions = List.copyOf(exceptions);
    }
}
