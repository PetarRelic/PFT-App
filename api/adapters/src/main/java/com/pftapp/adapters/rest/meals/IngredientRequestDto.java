package com.pftapp.adapters.rest.meals;

import com.pftapp.application.meals.IngredientRequest;

record IngredientRequestDto(String foodId, Double grams) {

    /** A missing food or grams makes the ingredient unknown, so the meal's ingredients are reported. */
    IngredientRequest toApplication() {
        return new IngredientRequest(foodId == null ? "" : foodId, grams == null ? 0 : grams);
    }
}
