package com.pftapp.adapters.rest.meals;

import com.pftapp.adapters.rest.RequiredFields;
import com.pftapp.application.meals.EntryChange;
import com.pftapp.domain.food.MealType;

/** MEAL-02c, MEAL-03a. */
record EntryChangeDto(MealType mealType, Double amount, Boolean eaten) {

    EntryChange toApplication() {
        new RequiredFields()
                .check(mealType, "mealType")
                .check(amount, "amount")
                .check(eaten, "eaten")
                .throwIfMissing();
        return new EntryChange(mealType, amount, eaten);
    }
}
