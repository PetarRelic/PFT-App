package com.pftapp.domain.food;

/** Energy and macros of an amount of food, unrounded. Carbs are without fiber (FOOD-4). */
public record Nutrients(double kcal, double proteinG, double fatG, double carbsG, double fiberG) {

    public static final Nutrients NONE = new Nutrients(0, 0, 0, 0, 0);

    public Nutrients plus(Nutrients other) {
        return new Nutrients(kcal + other.kcal, proteinG + other.proteinG, fatG + other.fatG, carbsG + other.carbsG,
                fiberG + other.fiberG);
    }

    /** MEAL-4: everything scales linearly. */
    public Nutrients times(double factor) {
        return new Nutrients(kcal * factor, proteinG * factor, fatG * factor, carbsG * factor, fiberG * factor);
    }

    /** MEAL-2, MEAL-6: the sort key of suggestions. */
    public double proteinPer100Kcal() {
        return kcal == 0 ? 0 : proteinG * 100 / kcal;
    }
}
