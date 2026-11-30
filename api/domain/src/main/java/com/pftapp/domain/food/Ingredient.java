package com.pftapp.domain.food;

/** A catalogue food and its grams in a recipe or a my meal. */
public record Ingredient(Food food, double grams) {

    public Nutrients nutrients() {
        return food.forGrams(grams);
    }
}
