package com.pftapp.domain.food;

import com.pftapp.domain.onboarding.FoodGroup;

import java.util.EnumSet;
import java.util.Set;

/** FOOD-2: every food is in exactly one group. The first ten are the groups a user can dislike (PRF-04c). */
public enum FoodCategory {
    FISH,
    SEAFOOD,
    RED_MEAT,
    PORK,
    POULTRY,
    OFFAL,
    MUSHROOMS,
    DAIRY,
    EGGS,
    LEGUMES,
    GRAINS,
    VEGETABLES,
    FRUIT,
    NUTS_SEEDS,
    FATS_OILS,
    SWEETS_SAUCES,
    OTHER;

    /** MEAL-11: groups a vegetarian does not eat. */
    private static final Set<FoodCategory> MEAT_AND_FISH = EnumSet.of(FISH, SEAFOOD, RED_MEAT, PORK, POULTRY, OFFAL);

    public boolean isMeatOrFish() {
        return MEAT_AND_FISH.contains(this);
    }

    public boolean belongsTo(FoodGroup group) {
        return name().equals(group.name());
    }
}
