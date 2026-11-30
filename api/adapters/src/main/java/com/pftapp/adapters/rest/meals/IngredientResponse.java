package com.pftapp.adapters.rest.meals;

import com.pftapp.domain.food.Ingredient;

/** A food and its whole grams in one serving. */
record IngredientResponse(String id, String nameSr, String nameEn, long grams) {

    static IngredientResponse perServing(Ingredient ingredient, int servings) {
        return new IngredientResponse(ingredient.food().id(), ingredient.food().nameSr(), ingredient.food().nameEn(),
                Math.round(ingredient.grams() / servings));
    }
}
