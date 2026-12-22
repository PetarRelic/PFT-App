package com.pftapp.adapters.rest.foodlog;

import com.pftapp.adapters.rest.RequiredFields;
import com.pftapp.application.foodlog.AppLanguage;
import com.pftapp.application.foodlog.DraftRequest;
import com.pftapp.domain.food.MealType;

import java.time.LocalDate;

/** AIL-1. */
record AiDraftRequestDto(String text, MealType mealType, LocalDate date, AppLanguage language) {

    DraftRequest toApplication() {
        new RequiredFields()
                .check(text, "text")
                .check(mealType, "mealType")
                .check(date, "date")
                .check(language, "language")
                .throwIfMissing();
        return new DraftRequest(text, mealType, date, language);
    }
}
