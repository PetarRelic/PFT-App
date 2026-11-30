package com.pftapp.adapters.rest.meals;

import com.pftapp.application.meals.FilterSummary;
import com.pftapp.domain.onboarding.Allergen;
import com.pftapp.domain.onboarding.DietType;
import com.pftapp.domain.onboarding.FoodGroup;

import java.util.List;
import java.util.Set;
import java.util.TreeSet;

/** PRF-04j. */
record FilterSummaryResponse(DietType dietType, Set<Allergen> allergies, Set<FoodGroup> dislikedGroups,
                             List<FoodNameResponse> dislikedFoods, List<FoodNameResponse> exceptions) {

    static FilterSummaryResponse from(FilterSummary filters) {
        return new FilterSummaryResponse(filters.dietType(), new TreeSet<>(filters.allergies()),
                new TreeSet<>(filters.dislikedGroups()),
                filters.dislikedFoods().stream().map(FoodNameResponse::from).toList(),
                filters.exceptions().stream().map(FoodNameResponse::from).toList());
    }
}
