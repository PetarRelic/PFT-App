package com.pftapp.application.meals;

import com.pftapp.domain.food.MealType;

import java.util.List;
import java.util.Set;

/** How a my meal is stored: food ids and grams, so values follow the catalogue (MEAL-09a). */
public record StoredMyMeal(String id, String name, Set<MealType> mealTypes, List<IngredientRequest> ingredients) {

    public StoredMyMeal {
        mealTypes = Set.copyOf(mealTypes);
        ingredients = List.copyOf(ingredients);
    }
}
