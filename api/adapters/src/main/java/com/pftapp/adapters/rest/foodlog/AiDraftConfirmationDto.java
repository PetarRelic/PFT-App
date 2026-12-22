package com.pftapp.adapters.rest.foodlog;

import com.pftapp.adapters.rest.RequiredFields;
import com.pftapp.application.account.InputProblem;
import com.pftapp.application.account.InvalidInputException;
import com.pftapp.application.foodlog.AppLanguage;
import com.pftapp.application.foodlog.ConfirmedRow;
import com.pftapp.application.foodlog.DraftConfirmation;
import com.pftapp.domain.food.MealType;
import com.pftapp.domain.foodlog.AmountSource;

import java.time.LocalDate;
import java.util.List;

/** AIL-4. */
record AiDraftConfirmationDto(String text, MealType mealType, LocalDate date, AppLanguage language, List<Row> rows) {

    DraftConfirmation toApplication() {
        new RequiredFields().check(rows, "rows").throwIfMissing();
        return new DraftConfirmation(new AiDraftRequestDto(text, mealType, date, language).toApplication(),
                rows.stream().map(Row::toApplication).toList());
    }

    /** Exactly one of foodId and estimate. */
    record Row(String foodId, AiEstimateDto estimate, Double grams, AmountSource amountSource) {

        ConfirmedRow toApplication() {
            new RequiredFields().check(grams, "grams").check(amountSource, "amountSource").throwIfMissing();
            if ((foodId == null) == (estimate == null)) {
                throw new InvalidInputException(List.of(InputProblem.format("rows")));
            }
            return foodId != null
                    ? new ConfirmedRow.Known(foodId, grams, amountSource)
                    : new ConfirmedRow.Estimate(estimate.toFood(grams, amountSource), Boolean.TRUE.equals(estimate.confirmedOdd()));
        }
    }
}
