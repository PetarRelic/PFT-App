package com.pftapp.adapters.rest.meals;

import com.pftapp.domain.food.Nutrients;

/** Nutrients rounded to 0.1 (contract schema Nutrients). */
public record NutrientsResponse(double kcal, double proteinG, double fatG, double carbsG, double fiberG) {

    public static NutrientsResponse from(Nutrients n) {
        return new NutrientsResponse(tenth(n.kcal()), tenth(n.proteinG()), tenth(n.fatG()), tenth(n.carbsG()),
                tenth(n.fiberG()));
    }

    private static double tenth(double value) {
        return Math.round(value * 10) / 10.0;
    }
}
