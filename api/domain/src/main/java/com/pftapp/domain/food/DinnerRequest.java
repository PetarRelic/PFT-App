package com.pftapp.domain.food;

import java.util.List;

/**
 * Everything the dinner helper needs (DIN-1, DIN-2, DIN-6b): the meals, the top-up foods, the filter, the day's
 * targets and what the day holds outside the dinner slot.
 */
public record DinnerRequest(List<MealOption> meals, List<Food> topUpFoods, MealFilter filter, DayTarget target,
                            Nutrients outsideDinner) {

    public DinnerRequest {
        meals = List.copyOf(meals);
        topUpFoods = List.copyOf(topUpFoods);
    }

    /** DIN-1: the targets minus every entry outside the dinner slot. */
    LeftForDinner left() {
        return new LeftForDinner(target.kcal() - outsideDinner.kcal(), target.proteinG() - outsideDinner.proteinG(),
                target.carbsG() - outsideDinner.carbsG());
    }
}
