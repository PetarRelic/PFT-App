package com.pftapp.domain.food;

import java.util.List;

/** SUG-1: the day's slots from the number of meals a day (MAC-6). */
public final class MealSlots {

    private MealSlots() {
    }

    public static List<MealType> forMealsPerDay(int mealsPerDay) {
        return switch (mealsPerDay) {
            case 3 -> List.of(MealType.BREAKFAST, MealType.LUNCH, MealType.DINNER);
            case 4 -> List.of(MealType.BREAKFAST, MealType.LUNCH, MealType.DINNER, MealType.SNACK);
            case 5 -> List.of(MealType.BREAKFAST, MealType.LUNCH, MealType.DINNER, MealType.SNACK, MealType.SNACK);
            default -> throw new IllegalArgumentException("Meals a day are 3 to 5: " + mealsPerDay);
        };
    }
}
