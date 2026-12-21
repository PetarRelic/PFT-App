package com.pftapp.domain.food;

import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;

/** DIN-6 to DIN-7: the top-up foods that pass the filters, most protein per kcal first, and how they are sized. */
final class TopUpFoods {

    private static final double SMALLEST_GRAMS = 50;
    private static final double GRAM_STEP = 10;
    private static final double LIGHT_MAX_GRAMS = 300;
    private static final int SHOWN = 3;
    private static final double EPSILON = 1e-9;

    private final List<Food> foods;
    private final boolean lowCarb;

    TopUpFoods(List<Food> topUpFoods, MealFilter filter, boolean lowCarb) {
        this.foods = topUpFoods.stream()
                .filter(filter::passesFood)
                .filter(food -> food.per100g().proteinG() > 0 && food.per100g().kcal() > 0)
                .sorted(Comparator.comparingDouble(TopUpFoods::proteinPerKcal).reversed().thenComparing(Food::id))
                .toList();
        this.lowCarb = lowCarb;
    }

    /** DIN-6b: the passing foods, most protein per kcal first. */
    List<Food> ordered() {
        return foods;
    }

    /** DIN-6, DIN-6a: the top-up for what a dinner leaves, and its alternatives, best first. */
    List<TopUp> forDinner(LeftForDinner room) {
        return sized(room, Portion.MAX_GRAMS).limit(SHOWN).toList();
    }

    /** DIN-7: top-up foods alone, at most 300 g each, most protein first. */
    List<TopUp> light(LeftForDinner left) {
        return sized(left, LIGHT_MAX_GRAMS)
                .sorted(Comparator.comparingDouble((TopUp topUp) -> topUp.nutrients().proteinG()).reversed()
                        .thenComparing(topUp -> topUp.food().id()))
                .limit(SHOWN)
                .toList();
    }

    private Stream<TopUp> sized(LeftForDinner room, double maxGrams) {
        return foods.stream().map(food -> size(food, room, maxGrams)).flatMap(Optional::stream);
    }

    /** DIN-6: the smallest of the grams that close the gap, fit the kcal and, for low carb, fit the carbs; down to 10 g. */
    private Optional<TopUp> size(Food food, LeftForDinner room, double maxGrams) {
        Nutrients per100g = food.per100g();
        double grams = Math.min(maxGrams, Math.min(gramsFor(room.proteinG(), per100g.proteinG()),
                gramsFor(room.kcal(), per100g.kcal())));
        if (lowCarb && per100g.carbsG() > 0) {
            grams = Math.min(grams, gramsFor(room.carbsG(), per100g.carbsG()));
        }
        double rounded = Math.floor(grams / GRAM_STEP + EPSILON) * GRAM_STEP;
        return rounded >= SMALLEST_GRAMS ? Optional.of(new TopUp(food, rounded, food.forGrams(rounded))) : Optional.empty();
    }

    private static double gramsFor(double amountLeft, double per100g) {
        return Math.max(0, amountLeft) / per100g * 100;
    }

    private static double proteinPerKcal(Food food) {
        return food.per100g().proteinG() / food.per100g().kcal();
    }
}
