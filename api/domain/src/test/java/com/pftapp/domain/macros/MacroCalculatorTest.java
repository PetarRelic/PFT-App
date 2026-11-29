package com.pftapp.domain.macros;

import com.pftapp.domain.profile.Sex;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;
import static org.assertj.core.api.Assertions.within;

class MacroCalculatorTest {

    private static final int FOUR_MEALS = 4;
    private static final int FOUR_TRAINING_DAYS = 4;

    private final MacroCalculator calculator = new MacroCalculator();

    private static MacroInput balanced(int targetKcal, Sex sex, double heightCm, double weightKg) {
        return new MacroInput(targetKcal, sex, heightCm, weightKg, CarbStyle.BALANCED, FOUR_TRAINING_DAYS, FOUR_MEALS);
    }

    @Test
    @DisplayName("MAC-A: 2210 kcal, 180 cm, 95 kg: reference 81 kg, 162 g protein, 61 g fat, 252 g carbs")
    void macA() {
        MacroPlan plan = calculator.calculate(balanced(2210, Sex.MALE, 180, 95));

        assertThat(plan.referenceWeightKg()).isCloseTo(81.0, within(0.005));
        assertThat(plan.trainingDay()).isEqualTo(new DayMacros(2210, 162, 61, 252));
        assertThat(plan.restDay()).isEqualTo(plan.trainingDay());
        assertThat(plan.perMeal()).isEqualTo(new MealGuide(552.5, 40.5));
        assertThat(plan.fiberG()).isEqualTo(31);
        assertThat(plan.flags()).isEmpty();
    }

    @Test
    @DisplayName("MAC-B: 1580 kcal, 165 cm, 70 kg: reference 68.06 kg, 136 g protein, 44 g fat, 160 g carbs")
    void macB() {
        MacroPlan plan = calculator.calculate(balanced(1580, Sex.FEMALE, 165, 70));

        assertThat(plan.referenceWeightKg()).isCloseTo(68.06, within(0.005));
        assertThat(plan.trainingDay()).isEqualTo(new DayMacros(1580, 136, 44, 160));
        assertThat(plan.perMeal()).isEqualTo(new MealGuide(395.0, 34.0));
        assertThat(plan.fiberG()).isEqualTo(22);
    }

    @Test
    @DisplayName("MAC-C: 1200 kcal, 155 cm, 60 kg: the 36 g fat minimum wins, 99 g carbs")
    void macC() {
        MacroPlan plan = calculator.calculate(balanced(1200, Sex.FEMALE, 155, 60));

        assertThat(plan.referenceWeightKg()).isCloseTo(60.0, within(0.005));
        assertThat(plan.trainingDay()).isEqualTo(new DayMacros(1200, 120, 36, 99));
        assertThat(plan.perMeal()).isEqualTo(new MealGuide(300.0, 30.0));
        assertThat(plan.fiberG()).isEqualTo(17);
        assertThat(plan.flags()).isEmpty();
    }

    @Test
    @DisplayName("MAC-5a: carbs under 50 g drop protein to 1.6 g/kg: 160 g protein, 60 g fat, 80 g carbs")
    void mac5a_proteinDropsToKeepCarbs() {
        MacroPlan plan = calculator.calculate(balanced(1500, Sex.MALE, 200, 120));

        assertThat(plan.trainingDay()).isEqualTo(new DayMacros(1500, 160, 60, 80));
        assertThat(plan.flags()).isEmpty();
    }

    @Test
    @DisplayName("MAC-5b: still under 50 g after the drop keeps the result and flags LOW_CARB")
    void mac5b_lowCarbFlag() {
        MacroPlan plan = calculator.calculate(balanced(1200, Sex.FEMALE, 190, 100));

        assertThat(plan.trainingDay()).isEqualTo(new DayMacros(1200, 144, 54, 34));
        assertThat(plan.flags()).containsExactly(MacroFlag.LOW_CARB);
    }

    @Test
    @DisplayName("MAC-6a: MAC-C over 5 meals is 24.0 g protein a meal and flags LOW_PROTEIN_MEAL")
    void mac6a_lowProteinMeal() {
        MacroInput input = new MacroInput(1200, Sex.FEMALE, 155, 60, CarbStyle.BALANCED, FOUR_TRAINING_DAYS, 5);

        MacroPlan plan = calculator.calculate(input);

        assertThat(plan.perMeal()).isEqualTo(new MealGuide(240.0, 24.0));
        assertThat(plan.flags()).containsExactly(MacroFlag.LOW_PROTEIN_MEAL);
    }

    @ParameterizedTest
    @ValueSource(ints = {2, 6})
    @DisplayName("MAC-6b: meal slots outside 3 to 5 are refused")
    void mac6b_mealSlotsOutOfRange(int mealsPerDay) {
        assertThatIllegalArgumentException().isThrownBy(
                () -> new MacroInput(1200, Sex.FEMALE, 155, 60, CarbStyle.BALANCED, FOUR_TRAINING_DAYS, mealsPerDay));
    }

    @Test
    @DisplayName("MAC-7a: water is 35 ml per kg: 95 kg drinks 3325 ml")
    void mac7a_water() {
        assertThat(calculator.calculate(balanced(2210, Sex.MALE, 180, 95)).waterMl()).isEqualTo(3325);
    }

    @Test
    @DisplayName("MAC-D: low carb with 4 training days shifts 162 kcal to training days; the week stays 7 x 2210")
    void macD_lowCarbShift() {
        MacroInput input = new MacroInput(2210, Sex.MALE, 180, 95, CarbStyle.LOW_CARB, 4, FOUR_MEALS);

        MacroPlan plan = calculator.calculate(input);

        assertThat(plan.trainingDay()).isEqualTo(new DayMacros(2370, 162, 138, 122));
        assertThat(plan.restDay()).isEqualTo(new DayMacros(1990, 162, 114, 81));
        assertThat(plan.flags()).isEmpty();
    }

    @Test
    @DisplayName("MAC-E: a rest day below the floor cancels the shift and flags SHIFT_LIMITED; carbs still follow low carb")
    void macE_shiftLimitedByFloor() {
        MacroInput input = new MacroInput(1200, Sex.FEMALE, 155, 60, CarbStyle.LOW_CARB, 3, FOUR_MEALS);

        MacroPlan plan = calculator.calculate(input);

        assertThat(plan.trainingDay()).isEqualTo(new DayMacros(1200, 120, 40, 90));
        assertThat(plan.restDay()).isEqualTo(new DayMacros(1200, 120, 53, 60));
        assertThat(plan.flags()).containsExactly(MacroFlag.SHIFT_LIMITED);
    }
}
