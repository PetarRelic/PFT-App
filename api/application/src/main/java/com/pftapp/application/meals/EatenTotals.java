package com.pftapp.application.meals;

import com.pftapp.domain.Rounding;
import com.pftapp.domain.food.Nutrients;

/** MEAL-03c: what was eaten, rounded half away from zero. */
public record EatenTotals(int kcal, int proteinG, int fatG, int carbsG) {

    static EatenTotals of(Nutrients eaten) {
        return new EatenTotals(Rounding.halfAwayFromZero(eaten.kcal()), Rounding.halfAwayFromZero(eaten.proteinG()),
                Rounding.halfAwayFromZero(eaten.fatG()), Rounding.halfAwayFromZero(eaten.carbsG()));
    }
}
