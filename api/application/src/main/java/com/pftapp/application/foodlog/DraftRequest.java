package com.pftapp.application.foodlog;

import com.pftapp.application.account.InputProblem;
import com.pftapp.application.account.InvalidInputException;
import com.pftapp.domain.food.MealType;
import com.pftapp.domain.foodlog.MealText;

import java.time.LocalDate;
import java.util.List;

/** AIL-1: what the user typed, and the meal, day and app language it was typed in. */
public record DraftRequest(String text, MealType mealType, LocalDate date, AppLanguage language) {

    MealText validText() {
        if (!MealText.isValid(text)) {
            throw new InvalidInputException(List.of(InputProblem.length("text", MealText.MIN_LENGTH, MealText.MAX_LENGTH)));
        }
        return new MealText(text.strip());
    }
}
