package com.pftapp.domain.food;

import java.util.List;
import java.util.Set;

/** RCP-1: ingredients are grams for the whole recipe; nutrition is computed per serving (RCP-2). */
public record Recipe(String id, String nameSr, String nameEn, Set<MealType> mealTypes, int servings, int prepMinutes,
                     List<Ingredient> ingredients, List<String> stepsSr, List<String> stepsEn) {

    public Recipe {
        mealTypes = Set.copyOf(mealTypes);
        ingredients = List.copyOf(ingredients);
        stepsSr = List.copyOf(stepsSr);
        stepsEn = List.copyOf(stepsEn);
    }

    public Nutrients perServing() {
        return ingredients.stream().map(Ingredient::nutrients).reduce(Nutrients.NONE, Nutrients::plus).times(1.0 / servings);
    }

    public MealOption toOption() {
        return new MealOption(id, MealOrigin.RECIPE, nameSr, nameEn, mealTypes, perServing(),
                ingredients.stream().map(Ingredient::food).toList());
    }
}
