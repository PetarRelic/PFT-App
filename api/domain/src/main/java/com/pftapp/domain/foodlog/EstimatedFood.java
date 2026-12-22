package com.pftapp.domain.foodlog;

import com.pftapp.domain.food.FoodCategory;
import com.pftapp.domain.food.MyFood;
import com.pftapp.domain.food.MyFoodNutrients;
import com.pftapp.domain.food.Portion;
import com.pftapp.domain.onboarding.Allergen;

import java.util.ArrayList;
import java.util.List;
import java.util.OptionalDouble;
import java.util.Set;

/** A food the AI found in a text, with its amount and per-100 g values. Untrusted until {@link #problems()} is empty. */
public record EstimatedFood(String name, double grams, AmountSource amountSource, MyFoodNutrients per100g,
                            FoodCategory group, Set<Allergen> allergens) {

    public EstimatedFood {
        allergens = Set.copyOf(allergens);
    }

    /** AIL-5, AIL-13: the same rules as a my food (UFD-1, UFD-2, UFD-2a), plus the row's grams. */
    public List<EstimateProblem> problems() {
        List<EstimateProblem> problems = new ArrayList<>();
        List<String> fields = MyFood.problems(name, per100g, OptionalDouble.empty());
        boolean nameIsWrong = fields.contains("name");
        if (nameIsWrong) {
            problems.add(EstimateProblem.NAME);
        }
        if (!Portion.isValidGrams(grams)) {
            problems.add(EstimateProblem.GRAMS);
        }
        if (fields.size() > (nameIsWrong ? 1 : 0)) {
            problems.add(EstimateProblem.VALUES);
        } else if (!per100g.energyAddsUp()) {
            problems.add(EstimateProblem.ENERGY);
        }
        return problems;
    }
}
