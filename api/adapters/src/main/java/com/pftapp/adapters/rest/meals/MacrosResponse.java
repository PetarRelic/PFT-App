package com.pftapp.adapters.rest.meals;

import com.pftapp.application.meals.EatenTotals;

/** MEAL-03c: whole kcal and grams. */
record MacrosResponse(int kcal, int proteinG, int fatG, int carbsG) {

    static MacrosResponse from(EatenTotals eaten) {
        return new MacrosResponse(eaten.kcal(), eaten.proteinG(), eaten.fatG(), eaten.carbsG());
    }
}
