package com.pftapp.domain.foodlog;

import com.pftapp.domain.food.Food;
import com.pftapp.domain.food.Nutrients;

import java.util.List;

/** AIL-1: one food of a draft. Nutrition is always computed here, never by the AI. */
public sealed interface DraftRow {

    double grams();

    AmountSource amountSource();

    Nutrients nutrients();

    /** A catalogue food or one of the user's my foods (AIL-12, CCH-2). */
    record Known(Food food, double grams, AmountSource amountSource) implements DraftRow {

        @Override
        public Nutrients nutrients() {
            return food.forGrams(grams);
        }
    }

    /** A new food with the AI's values, saved as a my food on confirm (AIL-11). */
    record Estimate(EstimatedFood food) implements DraftRow {

        private static final double VALUES_ARE_PER_GRAMS = 100;

        @Override
        public double grams() {
            return food.grams();
        }

        @Override
        public AmountSource amountSource() {
            return food.amountSource();
        }

        @Override
        public Nutrients nutrients() {
            return food.per100g().main().times(food.grams() / VALUES_ARE_PER_GRAMS);
        }
    }

    static Nutrients total(List<DraftRow> rows) {
        return rows.stream().map(DraftRow::nutrients).reduce(Nutrients.NONE, Nutrients::plus);
    }
}
