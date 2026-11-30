package com.pftapp.adapters.rest.meals;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.pftapp.domain.food.Food;
import com.pftapp.domain.food.FoodCategory;
import com.pftapp.domain.food.HouseholdUnit;
import com.pftapp.domain.onboarding.Allergen;

import java.util.Set;
import java.util.TreeSet;

/** FOOD-1, FOOD-6. */
@JsonInclude(JsonInclude.Include.NON_NULL)
record FoodResponse(String id, String nameSr, String nameEn, FoodCategory category, NutrientsResponse per100g,
                    Set<Allergen> allergens, HouseholdUnit unit, String source) {

    static FoodResponse from(Food food) {
        return new FoodResponse(food.id(), food.nameSr(), food.nameEn(), food.category(),
                NutrientsResponse.from(food.per100g()), new TreeSet<>(food.allergens()), food.unit().orElse(null),
                food.source());
    }
}
