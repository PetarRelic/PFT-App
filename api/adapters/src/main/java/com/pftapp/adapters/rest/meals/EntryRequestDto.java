package com.pftapp.adapters.rest.meals;

import com.pftapp.adapters.rest.RequiredFields;
import com.pftapp.application.meals.EntryKind;
import com.pftapp.application.meals.EntryRequest;
import com.pftapp.domain.food.MealType;

/** MEAL-02b, MEAL-03b. eaten defaults to false. */
record EntryRequestDto(MealType mealType, EntryKind kind, String refId, Double amount, Boolean eaten) {

    EntryRequest toApplication() {
        new RequiredFields()
                .check(mealType, "mealType")
                .check(kind, "kind")
                .check(refId, "refId")
                .check(amount, "amount")
                .throwIfMissing();
        return new EntryRequest(mealType, kind, refId, amount, Boolean.TRUE.equals(eaten));
    }
}
