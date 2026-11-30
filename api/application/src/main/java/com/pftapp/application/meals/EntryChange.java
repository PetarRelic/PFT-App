package com.pftapp.application.meals;

import com.pftapp.domain.food.MealType;

/** MEAL-02c, MEAL-03a. */
public record EntryChange(MealType mealType, double amount, boolean eaten) {
}
