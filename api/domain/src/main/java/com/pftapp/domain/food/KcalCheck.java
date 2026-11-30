package com.pftapp.domain.food;

/** FOOD-4: stated kcal against 4 × protein + 4 × carbs + 9 × fat + 2 × fiber. */
final class KcalCheck {

    private static final double TOLERANCE = 0.15;
    private static final double SMALL_FOOD_KCAL = 50;
    private static final double SMALL_FOOD_TOLERANCE_KCAL = 10;

    private KcalCheck() {
    }

    static boolean passes(Nutrients per100g) {
        double computed = 4 * per100g.proteinG() + 4 * per100g.carbsG() + 9 * per100g.fatG() + 2 * per100g.fiberG();
        double difference = Math.abs(computed - per100g.kcal());
        return per100g.kcal() < SMALL_FOOD_KCAL
                ? difference <= SMALL_FOOD_TOLERANCE_KCAL
                : difference <= TOLERANCE * per100g.kcal();
    }
}
