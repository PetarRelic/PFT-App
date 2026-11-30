package com.pftapp.application.meals;

import com.pftapp.domain.food.MealType;

/** MEAL-02b, MEAL-03b: what to add to a day. */
public record EntryRequest(MealType mealType, EntryKind kind, String refId, double amount, boolean eaten) {
}
