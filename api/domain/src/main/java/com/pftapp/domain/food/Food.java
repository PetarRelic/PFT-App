package com.pftapp.domain.food;

import com.pftapp.domain.onboarding.Allergen;

import java.util.Objects;
import java.util.Optional;
import java.util.Set;

/** One catalogue food (FOOD-1), with its values per 100 g. */
public record Food(String id, String nameSr, String nameEn, FoodCategory category, Nutrients per100g,
                   Set<Allergen> allergens, Optional<HouseholdUnit> unit, String source) {

    public Food {
        Objects.requireNonNull(id, "id");
        Objects.requireNonNull(category, "category");
        allergens = Set.copyOf(allergens);
    }

    public Nutrients forGrams(double grams) {
        return per100g.times(grams / 100);
    }
}
