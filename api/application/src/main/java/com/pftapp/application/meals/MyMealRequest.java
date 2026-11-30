package com.pftapp.application.meals;

import com.pftapp.domain.food.MealType;

import java.util.List;
import java.util.Set;

/** MEAL-09a. */
public record MyMealRequest(String name, Set<MealType> mealTypes, List<IngredientRequest> ingredients) {

    public MyMealRequest {
        mealTypes = Set.copyOf(mealTypes);
        ingredients = List.copyOf(ingredients);
    }
}
