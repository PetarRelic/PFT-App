package com.pftapp.application.meals;

import com.pftapp.domain.food.MealType;
import com.pftapp.domain.food.Nutrients;

import java.time.LocalDate;
import java.util.UUID;

/**
 * DAY-1: one entry of a day. The amount is servings, or grams for a single food. The names and nutrients are kept
 * as they were when the entry was added (DAY-4).
 */
public record FoodEntry(UUID id, LocalDate date, MealType mealType, EntryKind kind, String refId, String nameSr,
                        String nameEn, double amount, Nutrients nutrients, boolean eaten, boolean allergenWarning) {

    /** MEAL-02c, MEAL-03a: a new meal type, amount or eaten mark; nutrients scale with the amount (DAY-4). */
    FoodEntry changed(MealType newType, double newAmount, boolean newEaten) {
        return new FoodEntry(id, date, newType, kind, refId, nameSr, nameEn, newAmount,
                nutrients.times(newAmount / amount), newEaten, allergenWarning);
    }
}
