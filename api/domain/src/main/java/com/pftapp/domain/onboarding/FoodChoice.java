package com.pftapp.domain.onboarding;

import com.pftapp.domain.macros.CarbStyle;

import java.util.Objects;
import java.util.Set;

/** Step 4 (PRF-04). */
public record FoodChoice(
        DietType dietType,
        Set<Allergen> allergies,
        Set<FoodGroup> dislikedGroups,
        int mealsPerDay,
        CarbStyle carbStyle) {

    public FoodChoice {
        Objects.requireNonNull(dietType, "dietType");
        Objects.requireNonNull(carbStyle, "carbStyle");
        allergies = Set.copyOf(allergies);
        dislikedGroups = Set.copyOf(dislikedGroups);
    }
}
