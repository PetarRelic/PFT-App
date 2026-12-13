package com.pftapp.adapters.rest.meals;

import com.pftapp.adapters.rest.RequiredFields;
import com.pftapp.application.meals.MyFoodRequest;
import com.pftapp.domain.food.FoodCategory;
import com.pftapp.domain.food.MyFoodSource;
import com.pftapp.domain.onboarding.Allergen;

import java.util.Optional;
import java.util.OptionalDouble;
import java.util.Set;

/** UFD-1 (contract schema MyFoodRequest). */
record MyFoodRequestDto(String name, FoodValuesDto per100g, Double servingG, String barcode, FoodCategory group,
                        Set<Allergen> allergens, MyFoodSource source, Boolean confirmedOdd) {

    MyFoodRequest toApplication() {
        new RequiredFields()
                .check(name, "name")
                .check(per100g, "per100g")
                .check(group, "group")
                .check(allergens, "allergens")
                .check(source, "source")
                .throwIfMissing();
        return new MyFoodRequest(name, per100g.toMyFoodNutrients(),
                servingG == null ? OptionalDouble.empty() : OptionalDouble.of(servingG), Optional.ofNullable(barcode),
                group, allergens, source, Boolean.TRUE.equals(confirmedOdd));
    }
}
