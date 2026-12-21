package com.pftapp.adapters.rest.meals;

import com.pftapp.application.meals.DinnerSuggestionView;
import com.pftapp.domain.food.DinnerStatus;
import com.pftapp.domain.food.DinnerSuggestion;
import com.pftapp.domain.food.LeftForDinner;
import com.pftapp.domain.food.SuggestedDinner;
import com.pftapp.domain.food.TopUp;

import java.util.List;

/** DIN-1 to DIN-9 (contract schema DinnerSuggestion). */
record DinnerSuggestionResponse(DinnerStatus status, boolean dinnerPlanned, boolean lowCarb, LeftResponse left,
                                List<DinnerResponse> dinners, List<TopUpResponse> light) {

    static DinnerSuggestionResponse from(DinnerSuggestionView view) {
        DinnerSuggestion s = view.suggestion();
        return new DinnerSuggestionResponse(s.status(), view.dinnerPlanned(), s.lowCarb(), LeftResponse.from(s.left()),
                s.dinners().stream().map(DinnerResponse::from).toList(), TopUpResponse.all(s.light()));
    }

    /** DIN-1, rounded to 0.1. */
    record LeftResponse(double kcal, double proteinG, double carbsG) {

        static LeftResponse from(LeftForDinner left) {
            return new LeftResponse(tenth(left.kcal()), tenth(left.proteinG()), tenth(left.carbsG()));
        }

        private static double tenth(double value) {
            return Math.round(value * 10) / 10.0;
        }
    }

    /** DIN-3 to DIN-6a. */
    record DinnerResponse(String kind, String id, String nameSr, String nameEn, double servings,
                          NutrientsResponse nutrients, int carbsOver, List<TopUpResponse> topUps) {

        static DinnerResponse from(SuggestedDinner dinner) {
            return new DinnerResponse(dinner.option().origin().name(), dinner.option().id(), dinner.option().nameSr(),
                    dinner.option().nameEn(), dinner.servings(), NutrientsResponse.from(dinner.nutrients()),
                    dinner.carbsOver(), TopUpResponse.all(dinner.topUps()));
        }
    }

    /** DIN-6, DIN-7. */
    record TopUpResponse(String foodId, String nameSr, String nameEn, double grams, NutrientsResponse nutrients) {

        static List<TopUpResponse> all(List<TopUp> topUps) {
            return topUps.stream().map(TopUpResponse::from).toList();
        }

        static TopUpResponse from(TopUp topUp) {
            return new TopUpResponse(topUp.food().id(), topUp.food().nameSr(), topUp.food().nameEn(), topUp.grams(),
                    NutrientsResponse.from(topUp.nutrients()));
        }
    }
}
