package com.pftapp.application.meals;

import com.pftapp.domain.food.FoodCategory;
import com.pftapp.domain.food.MyFoodNutrients;
import com.pftapp.domain.food.MyFoodSource;
import com.pftapp.domain.onboarding.Allergen;

import java.util.Optional;
import java.util.OptionalDouble;
import java.util.Set;

/** UFD-1: what the user typed or confirmed; confirmedOdd is the "The label says so" tick (UFD-2a). */
public record MyFoodRequest(String name, MyFoodNutrients per100g, OptionalDouble servingG, Optional<String> barcode,
                            FoodCategory group, Set<Allergen> allergens, MyFoodSource source, boolean confirmedOdd) {

    public MyFoodRequest {
        allergens = Set.copyOf(allergens);
    }
}
