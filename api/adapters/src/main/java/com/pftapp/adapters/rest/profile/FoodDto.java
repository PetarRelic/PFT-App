package com.pftapp.adapters.rest.profile;

import com.pftapp.adapters.rest.RequiredFields;
import com.pftapp.domain.macros.CarbStyle;
import com.pftapp.domain.onboarding.Allergen;
import com.pftapp.domain.onboarding.DietType;
import com.pftapp.domain.onboarding.FoodChoice;
import com.pftapp.domain.onboarding.FoodGroup;

import java.util.Set;
import java.util.TreeSet;

/** PRF-04. dislikedFoods and exceptions may be left out, which means none (PRF-04e, PRF-04f). */
public record FoodDto(DietType dietType, Set<Allergen> allergies, Set<FoodGroup> dislikedGroups, Integer mealsPerDay,
                      CarbStyle carbStyle, Set<String> dislikedFoods, Set<String> exceptions) {

    public static FoodDto from(FoodChoice food) {
        return new FoodDto(food.dietType(), new TreeSet<>(food.allergies()), new TreeSet<>(food.dislikedGroups()),
                food.mealsPerDay(), food.carbStyle(), new TreeSet<>(food.dislikedFoods()),
                new TreeSet<>(food.exceptions()));
    }

    FoodChoice toDomain() {
        new RequiredFields()
                .check(dietType, "dietType")
                .check(allergies, "allergies")
                .check(dislikedGroups, "dislikedGroups")
                .check(mealsPerDay, "mealsPerDay")
                .check(carbStyle, "carbStyle")
                .throwIfMissing();
        return new FoodChoice(dietType, allergies, dislikedGroups, mealsPerDay, carbStyle, orNone(dislikedFoods),
                orNone(exceptions));
    }

    private static Set<String> orNone(Set<String> ids) {
        return ids == null ? Set.of() : ids;
    }
}
