package com.pftapp.adapters.rest.meals;

import com.pftapp.application.meals.MyMealView;
import com.pftapp.domain.food.MealType;
import com.pftapp.domain.onboarding.Allergen;

import java.util.List;
import java.util.Set;
import java.util.TreeSet;

/** MEAL-09a: an own meal with its values per serving. */
record MyMealResponse(String id, String name, Set<MealType> mealTypes, List<IngredientResponse> ingredients,
                      NutrientsResponse perServing, Set<Allergen> allergens) {

    static MyMealResponse from(MyMealView meal) {
        return new MyMealResponse(meal.id(), meal.name(), new TreeSet<>(meal.mealTypes()),
                meal.ingredients().stream().map(ingredient -> IngredientResponse.perServing(ingredient, 1)).toList(),
                NutrientsResponse.from(meal.perServing()), new TreeSet<>(meal.meal().toOption().allergens()));
    }
}
