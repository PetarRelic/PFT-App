package com.pftapp.adapters.rest.meals;

import com.pftapp.domain.food.DayTarget;

/** The day's targets in whole kcal and grams (MEAL-1). */
record DayTargetResponse(long kcal, long proteinG, long fatG, long carbsG, long floorKcal, boolean lowCarb) {

    static DayTargetResponse from(DayTarget target) {
        return new DayTargetResponse(Math.round(target.kcal()), Math.round(target.proteinG()),
                Math.round(target.fatG()), Math.round(target.carbsG()), Math.round(target.floorKcal()), target.lowCarb());
    }
}
