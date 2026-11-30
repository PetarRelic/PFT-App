package com.pftapp.application.privacy;

import com.pftapp.domain.food.MealType;

import java.util.List;
import java.util.Set;

/** PRIV-01c: an own meal as it was saved, with its ingredients named. */
public record ExportedMyMeal(String id, String name, Set<MealType> mealTypes, List<ExportedIngredient> ingredients) {
}
