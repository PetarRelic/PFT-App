package com.pftapp.domain.food;

import com.pftapp.domain.onboarding.Allergen;

import java.util.EnumSet;
import java.util.List;
import java.util.Set;

/** A meal that can be suggested: a recipe or a my meal, with one serving's nutrients and its foods (for filters). */
public record MealOption(String id, MealOrigin origin, String nameSr, String nameEn, Set<MealType> mealTypes,
                         Nutrients perServing, List<Food> foods) {

    public MealOption {
        mealTypes = Set.copyOf(mealTypes);
        foods = List.copyOf(foods);
    }

    public boolean isMine() {
        return origin == MealOrigin.MY_MEAL;
    }

    public boolean suits(MealType type) {
        return mealTypes.contains(type);
    }

    /** RCP-4: every allergen of every food. */
    public Set<Allergen> allergens() {
        Set<Allergen> all = EnumSet.noneOf(Allergen.class);
        foods.forEach(food -> all.addAll(food.allergens()));
        return all;
    }

    /** RCP-4, MEAL-11: no meat or fish. */
    public boolean isVegetarian() {
        return foods.stream().noneMatch(food -> food.category().isMeatOrFish());
    }
}
