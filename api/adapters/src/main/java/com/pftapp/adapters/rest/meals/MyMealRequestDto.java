package com.pftapp.adapters.rest.meals;

import com.pftapp.adapters.rest.RequiredFields;
import com.pftapp.application.meals.MyMealRequest;
import com.pftapp.domain.food.MealType;

import java.util.List;
import java.util.Set;

/** MEAL-09a. */
record MyMealRequestDto(String name, Set<MealType> mealTypes, List<IngredientRequestDto> ingredients) {

    MyMealRequest toApplication() {
        new RequiredFields()
                .check(name, "name")
                .check(mealTypes, "mealTypes")
                .check(ingredients, "ingredients")
                .throwIfMissing();
        return new MyMealRequest(name, mealTypes,
                ingredients.stream().map(IngredientRequestDto::toApplication).toList());
    }
}
