package com.pftapp.domain.onboarding;

import com.pftapp.domain.macros.CarbStyle;

import java.util.Objects;
import java.util.Set;

/** Step 4 (PRF-04): diet, allergies, disliked groups and, from milestone 6, single foods and exceptions (PRF-04e/f). */
public record FoodChoice(
        DietType dietType,
        Set<Allergen> allergies,
        Set<FoodGroup> dislikedGroups,
        int mealsPerDay,
        CarbStyle carbStyle,
        Set<String> dislikedFoods,
        Set<String> exceptions) {

    public FoodChoice {
        Objects.requireNonNull(dietType, "dietType");
        Objects.requireNonNull(carbStyle, "carbStyle");
        allergies = Set.copyOf(allergies);
        dislikedGroups = Set.copyOf(dislikedGroups);
        dislikedFoods = Set.copyOf(dislikedFoods);
        exceptions = Set.copyOf(exceptions);
    }

    /** PRF-04i: answers without single dislikes or exceptions. */
    public FoodChoice(DietType dietType, Set<Allergen> allergies, Set<FoodGroup> dislikedGroups, int mealsPerDay,
                      CarbStyle carbStyle) {
        this(dietType, allergies, dislikedGroups, mealsPerDay, carbStyle, Set.of(), Set.of());
    }
}
