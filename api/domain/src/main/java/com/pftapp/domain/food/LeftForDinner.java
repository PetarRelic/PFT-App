package com.pftapp.domain.food;

/** DIN-1: kcal, protein and carbs left for dinner, unrounded. Any of them can be below zero. */
public record LeftForDinner(double kcal, double proteinG, double carbsG) {

    /** What is still left after a portion. */
    LeftForDinner minus(Nutrients nutrients) {
        return new LeftForDinner(kcal - nutrients.kcal(), proteinG - nutrients.proteinG(), carbsG - nutrients.carbsG());
    }
}
