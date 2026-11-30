package com.pftapp.adapters.rest.meals;

import com.pftapp.domain.food.MealType;
import com.pftapp.domain.food.Recipe;
import com.pftapp.domain.onboarding.Allergen;

import java.util.List;
import java.util.Set;
import java.util.TreeSet;

/** MEAL-04a: the recipe sheet. */
record RecipeResponse(String id, String nameSr, String nameEn, Set<MealType> mealTypes, int servings, int prepMinutes,
                      List<IngredientResponse> ingredients, List<String> stepsSr, List<String> stepsEn,
                      NutrientsResponse perServing, Set<Allergen> allergens) {

    static RecipeResponse from(Recipe recipe) {
        return new RecipeResponse(recipe.id(), recipe.nameSr(), recipe.nameEn(), new TreeSet<>(recipe.mealTypes()),
                recipe.servings(), recipe.prepMinutes(),
                recipe.ingredients().stream().map(i -> IngredientResponse.perServing(i, recipe.servings())).toList(),
                recipe.stepsSr(), recipe.stepsEn(), NutrientsResponse.from(recipe.perServing()),
                new TreeSet<>(recipe.toOption().allergens()));
    }
}
