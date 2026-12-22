package com.pftapp.application.foodlog;

import com.pftapp.domain.food.FoodCategory;
import com.pftapp.domain.food.MyFoodNutrients;
import com.pftapp.domain.foodlog.AmountSource;
import com.pftapp.domain.foodlog.EstimatedFood;
import com.pftapp.domain.onboarding.Allergen;

import java.util.OptionalDouble;
import java.util.Set;

/** Rows the scripted AI gives in tests. */
final class ScriptedFoods {

    static final EstimatedFood EGGS = food("jaja", 100, AmountSource.ESTIMATED, values(143, 12.6, 9.5, 0.7), FoodCategory.EGGS, Allergen.EGGS);
    static final EstimatedFood BREAD = food("beli hleb", 30, AmountSource.ESTIMATED, values(265, 9, 3.2, 49), FoodCategory.GRAINS, Allergen.GLUTEN);
    static final EstimatedFood CHICKEN = food("chicken breast", 200, AmountSource.STATED, values(165, 31, 3.6, 0), FoodCategory.POULTRY);

    /** AIL-h: 4 × 20 + 9 × 10 = 170 kcal, not 50. */
    static final EstimatedFood ODD_YOGURT = food("jogurt", 200, AmountSource.ESTIMATED, values(50, 20, 10, 0), FoodCategory.DAIRY);
    static final EstimatedFood GOOD_YOGURT = food("jogurt", 200, AmountSource.ESTIMATED, values(60, 3.3, 3.2, 4.6), FoodCategory.DAIRY);

    private ScriptedFoods() {
    }

    static MyFoodNutrients values(double kcal, double protein, double fat, double carbs) {
        return new MyFoodNutrients(kcal, protein, fat, carbs, OptionalDouble.of(0), OptionalDouble.empty(),
                OptionalDouble.empty(), OptionalDouble.empty());
    }

    private static EstimatedFood food(String name, double grams, AmountSource source, MyFoodNutrients values,
                                      FoodCategory group, Allergen... allergens) {
        return new EstimatedFood(name, grams, source, values, group, Set.of(allergens));
    }
}
