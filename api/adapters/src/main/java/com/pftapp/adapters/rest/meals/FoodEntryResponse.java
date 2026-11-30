package com.pftapp.adapters.rest.meals;

import com.pftapp.application.meals.EntryKind;
import com.pftapp.application.meals.FoodEntry;
import com.pftapp.domain.food.MealType;

import java.time.LocalDate;
import java.util.UUID;

/** DAY-1, DAY-4, DAY-5. */
public record FoodEntryResponse(UUID id, LocalDate date, MealType mealType, EntryKind kind, String refId, String nameSr,
                         String nameEn, double amount, NutrientsResponse nutrients, boolean eaten,
                         boolean allergenWarning) {

    public static FoodEntryResponse from(FoodEntry entry) {
        return new FoodEntryResponse(entry.id(), entry.date(), entry.mealType(), entry.kind(), entry.refId(),
                entry.nameSr(), entry.nameEn(), entry.amount(), NutrientsResponse.from(entry.nutrients()), entry.eaten(),
                entry.allergenWarning());
    }
}
