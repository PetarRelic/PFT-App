package com.pftapp.application.meals;

/** MEAL-09a: a catalogue food and its grams for one serving. */
public record IngredientRequest(String foodId, double grams) {
}
