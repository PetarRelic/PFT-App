package com.pftapp.domain.foodlog;

import com.pftapp.domain.food.FoodCategory;
import com.pftapp.domain.food.MyFoodNutrients;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.List;
import java.util.OptionalDouble;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

class EstimatedFoodTest {

    private static final MyFoodNutrients CHICKEN = values(165, 31, 3.6, 0);

    private static MyFoodNutrients values(double kcal, double protein, double fat, double carbs) {
        return new MyFoodNutrients(kcal, protein, fat, carbs, OptionalDouble.of(0), OptionalDouble.empty(),
                OptionalDouble.empty(), OptionalDouble.empty());
    }

    private static EstimatedFood food(String name, double grams, MyFoodNutrients values) {
        return new EstimatedFood(name, grams, AmountSource.ESTIMATED, values, FoodCategory.POULTRY, Set.of());
    }

    @Test
    @DisplayName("AIL-g: 200 g at 165 kcal per 100 g is 330 kcal, 62 g protein, 7.2 g fat, 0 g carbs")
    void nutrition() {
        DraftRow row = new DraftRow.Estimate(food("chicken breast", 200, CHICKEN));

        assertThat(row.nutrients().kcal()).isEqualTo(330);
        assertThat(row.nutrients().proteinG()).isEqualTo(62);
        assertThat(row.nutrients().fatG()).isEqualTo(7.2);
        assertThat(row.nutrients().carbsG()).isZero();
    }

    @Test
    @DisplayName("AIL-h: 50 kcal with 20 g protein and 10 g fat fails the energy check (UFD-2a)")
    void energyDoesNotAddUp() {
        assertThat(food("jogurt", 200, values(50, 20, 10, 0)).problems()).containsExactly(EstimateProblem.ENERGY);
    }

    @Test
    @DisplayName("AIL-13: a good row has no problems")
    void good() {
        assertThat(food("chicken breast", 200, CHICKEN).problems()).isEmpty();
    }

    @ParameterizedTest(name = "{0} g")
    @DisplayName("AIL-5: each row is 1 to 2,000 g")
    @ValueSource(doubles = {0, 0.9, 2000.5, -5, Double.NaN})
    void gramsOutOfRange(double grams) {
        assertThat(food("chicken breast", grams, CHICKEN).problems()).containsExactly(EstimateProblem.GRAMS);
    }

    @Test
    @DisplayName("AIL-13: names are 1 to 80 characters and values follow UFD-2")
    void nameAndValues() {
        assertThat(food(" ", 10, CHICKEN).problems()).containsExactly(EstimateProblem.NAME);
        assertThat(food("x".repeat(81), 10, CHICKEN).problems()).containsExactly(EstimateProblem.NAME);
        assertThat(food("ulje", 10, values(950, 0, 100, 0)).problems()).containsExactly(EstimateProblem.VALUES);
        assertThat(food("sir", 10, values(300, 60, 60, 0)).problems()).contains(EstimateProblem.VALUES);
    }

    @Test
    @DisplayName("AIL-1: the draft's total is the sum of its rows")
    void total() {
        DraftRow row = new DraftRow.Estimate(food("chicken breast", 200, CHICKEN));

        assertThat(DraftRow.total(List.of(row, row)).kcal()).isEqualTo(660);
        assertThat(DraftRow.total(List.of()).kcal()).isZero();
    }
}
