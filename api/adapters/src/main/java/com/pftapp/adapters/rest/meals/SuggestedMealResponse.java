package com.pftapp.adapters.rest.meals;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.pftapp.domain.food.MealOption;
import com.pftapp.domain.food.MealOrigin;
import com.pftapp.domain.food.SuggestedMeal;
import com.pftapp.domain.onboarding.Allergen;

import java.util.Map;
import java.util.Set;
import java.util.TreeSet;

/** SUG-4, SUG-5: one suggestion card. */
@JsonInclude(JsonInclude.Include.NON_NULL)
record SuggestedMealResponse(String id, MealOrigin origin, String nameSr, String nameEn, NutrientsResponse perServing,
                             Set<Allergen> allergens, Integer prepMinutes, boolean fits, int kcalOver,
                             int carbsOver) {

    static SuggestedMealResponse from(SuggestedMeal suggested, Map<String, Integer> prepMinutes) {
        MealOption option = suggested.option();
        Integer minutes = option.isMine() ? null : prepMinutes.get(option.id());
        return new SuggestedMealResponse(option.id(), option.origin(), option.nameSr(), option.nameEn(),
                NutrientsResponse.from(option.perServing()), new TreeSet<>(option.allergens()), minutes,
                suggested.fits(), suggested.kcalOver(), suggested.carbsOver());
    }
}
