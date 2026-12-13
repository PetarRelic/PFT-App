package com.pftapp.adapters.rest.meals;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.pftapp.domain.food.FoodCategory;
import com.pftapp.domain.food.MyFood;
import com.pftapp.domain.food.MyFoodSource;
import com.pftapp.domain.onboarding.Allergen;
import com.pftapp.domain.scan.Barcode;

import java.util.Set;
import java.util.TreeSet;

/** UFD-1 (contract schema MyFood). */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record MyFoodResponse(String id, String foodId, String name, FoodValuesDto per100g, Double servingG,
                             String barcode, FoodCategory group, Set<Allergen> allergens, MyFoodSource source) {

    public static MyFoodResponse from(MyFood food) {
        return new MyFoodResponse(food.id(), food.foodId(), food.name(), FoodValuesDto.from(food.per100g()),
                FoodValuesDto.orNull(food.servingG()), food.barcode().map(Barcode::value).orElse(null), food.group(),
                new TreeSet<>(food.allergens()), food.source());
    }
}
