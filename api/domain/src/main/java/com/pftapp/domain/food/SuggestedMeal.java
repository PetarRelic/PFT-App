package com.pftapp.domain.food;

/** SUG-4, SUG-5: a meal with its Fits or +N kcal over tag, and the carbs over for low carb. */
public record SuggestedMeal(MealOption option, boolean fits, int kcalOver, int carbsOver) {
}
