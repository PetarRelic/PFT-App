package com.pftapp.adapters.rest.foodlog;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.pftapp.adapters.rest.RequiredFields;
import com.pftapp.adapters.rest.meals.FoodValuesDto;
import com.pftapp.domain.food.FoodCategory;
import com.pftapp.domain.foodlog.AmountSource;
import com.pftapp.domain.foodlog.EstimatedFood;
import com.pftapp.domain.onboarding.Allergen;

import java.util.Set;
import java.util.TreeSet;

/** AIL-11 (contract schema AiEstimate). confirmedOdd comes only in a confirmation. */
@JsonInclude(JsonInclude.Include.NON_NULL)
record AiEstimateDto(String name, FoodValuesDto per100g, FoodCategory group, Set<Allergen> allergens, Boolean confirmedOdd) {

    static AiEstimateDto from(EstimatedFood food) {
        return new AiEstimateDto(food.name(), FoodValuesDto.from(food.per100g()), food.group(),
                new TreeSet<>(food.allergens()), null);
    }

    EstimatedFood toFood(double grams, AmountSource amountSource) {
        new RequiredFields()
                .check(name, "name")
                .check(per100g, "per100g")
                .check(group, "group")
                .check(allergens, "allergens")
                .throwIfMissing();
        return new EstimatedFood(name, grams, amountSource, per100g.toMyFoodNutrients(), group, allergens);
    }
}
