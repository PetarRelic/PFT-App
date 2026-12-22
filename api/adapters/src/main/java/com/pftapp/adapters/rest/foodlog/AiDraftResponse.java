package com.pftapp.adapters.rest.foodlog;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.pftapp.adapters.rest.meals.FoodResponse;
import com.pftapp.adapters.rest.meals.NutrientsResponse;
import com.pftapp.application.foodlog.MealDraft;
import com.pftapp.domain.food.MealType;
import com.pftapp.domain.foodlog.AmountSource;
import com.pftapp.domain.foodlog.DraftRow;

import java.time.LocalDate;
import java.util.List;

/** AIL-1, AIL-13. */
record AiDraftResponse(MealType mealType, LocalDate date, List<Row> rows, NutrientsResponse total,
                       List<String> couldNotWorkOut) {

    static AiDraftResponse from(MealDraft draft) {
        return new AiDraftResponse(draft.mealType(), draft.date(), draft.rows().stream().map(Row::from).toList(),
                NutrientsResponse.from(DraftRow.total(draft.rows())), draft.couldNotWorkOut());
    }

    /** Has either food or estimate. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    record Row(FoodResponse food, AiEstimateDto estimate, double grams, AmountSource amountSource, NutrientsResponse nutrients) {

        static Row from(DraftRow row) {
            return switch (row) {
                case DraftRow.Known known -> new Row(FoodResponse.from(known.food()), null, row.grams(), row.amountSource(),
                        NutrientsResponse.from(row.nutrients()));
                case DraftRow.Estimate estimate -> new Row(null, AiEstimateDto.from(estimate.food()), row.grams(),
                        row.amountSource(), NutrientsResponse.from(row.nutrients()));
            };
        }
    }
}
