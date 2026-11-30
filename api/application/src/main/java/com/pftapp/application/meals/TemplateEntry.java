package com.pftapp.application.meals;

import com.pftapp.domain.food.MealType;
import com.pftapp.domain.food.Nutrients;

/** One meal of a day template (MEAL-10a), kept as it was on the day it was saved. */
public record TemplateEntry(MealType mealType, EntryKind kind, String refId, String nameSr, String nameEn,
                            double amount, Nutrients nutrients, boolean allergenWarning) {
}
