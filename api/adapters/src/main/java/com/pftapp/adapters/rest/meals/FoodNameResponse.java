package com.pftapp.adapters.rest.meals;

import com.pftapp.domain.food.Food;

record FoodNameResponse(String id, String nameSr, String nameEn) {

    static FoodNameResponse from(Food food) {
        return new FoodNameResponse(food.id(), food.nameSr(), food.nameEn());
    }
}
