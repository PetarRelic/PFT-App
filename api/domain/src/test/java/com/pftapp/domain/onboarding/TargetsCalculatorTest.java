package com.pftapp.domain.onboarding;

import com.pftapp.domain.calories.CalorieFlag;
import com.pftapp.domain.macros.CarbStyle;
import com.pftapp.domain.macros.DayMacros;
import com.pftapp.domain.macros.MealGuide;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.Set;

import static com.pftapp.domain.onboarding.OnboardingFixtures.PLAN_DATE;
import static com.pftapp.domain.onboarding.OnboardingFixtures.allStepsAnswered;
import static com.pftapp.domain.onboarding.OnboardingFixtures.calABody;
import static com.pftapp.domain.onboarding.OnboardingFixtures.calAGoal;
import static org.assertj.core.api.Assertions.assertThat;

class TargetsCalculatorTest {

    private final TargetsCalculator calculator = new TargetsCalculator();

    @Test
    @DisplayName("PRF-00e: the summary for CAL-A shows CAL-A, CAL-6a and MAC-A")
    void summaryForCalA() {
        PlanTargets targets = calculator.calculate(allStepsAnswered(), PLAN_DATE);

        assertThat(targets.targetKcal()).isEqualTo(2210);
        assertThat(targets.expectedWeeklyLossKg()).isEqualTo(0.67);
        assertThat(targets.goalDate()).contains(LocalDate.of(2027, 3, 16));
        assertThat(targets.calorieFlags()).containsExactly(CalorieFlag.PACE_CAPPED);
        assertThat(targets.macros().trainingDay()).isEqualTo(new DayMacros(2210, 162, 61, 252));
        assertThat(targets.macros().restDay()).isEqualTo(new DayMacros(2210, 162, 61, 252));
        assertThat(targets.macros().perMeal()).isEqualTo(new MealGuide(552.5, 40.5));
        assertThat(targets.macros().fiberG()).isEqualTo(31);
    }

    @Test
    @DisplayName("PRF-02a: the goal step preview works before training and food are answered")
    void previewWithBodyAndGoalOnly() {
        PlanTargets targets = calculator.calculate(Answers.empty().withBody(calABody()).withGoal(calAGoal()), PLAN_DATE);

        assertThat(targets.targetKcal()).isEqualTo(2210);
        assertThat(targets.goalDate()).contains(LocalDate.of(2027, 3, 16));
        assertThat(targets.macros().trainingDay()).isEqualTo(new DayMacros(2210, 162, 61, 252));
    }

    @Test
    @DisplayName("PRF-04d: low carb with 4 training days gives MAC-D")
    void lowCarbUsesTrainingDays() {
        Answers answers = allStepsAnswered()
                .withFood(new FoodChoice(DietType.OMNIVORE, Set.of(), Set.of(), 4, CarbStyle.LOW_CARB));

        PlanTargets targets = calculator.calculate(answers, PLAN_DATE);

        assertThat(targets.macros().trainingDay()).isEqualTo(new DayMacros(2370, 162, 138, 122));
        assertThat(targets.macros().restDay()).isEqualTo(new DayMacros(1990, 162, 114, 81));
    }

    @Test
    @DisplayName("PRF-05b: the goal date counts from the plan date")
    void goalDateFromPlanDate() {
        PlanTargets targets = calculator.calculate(allStepsAnswered(), PLAN_DATE.plusDays(10));

        assertThat(targets.goalDate()).contains(LocalDate.of(2027, 3, 26));
    }

    @Test
    @DisplayName("PROG-04b: accepted changes are added to the CAL target, and macros and goal date follow the new target")
    void acceptedChangesOnTop() {
        PlanTargets targets = calculator.calculate(allStepsAnswered(), PLAN_DATE, -100);

        assertThat(targets.targetKcal()).isEqualTo(2110);
        assertThat(targets.macros().trainingDay().kcal()).isEqualTo(2110);
        assertThat(targets.expectedWeeklyLossKg()).isEqualTo(0.76);
        assertThat(targets.goalDate().orElseThrow()).isBefore(LocalDate.of(2027, 3, 16));
        assertThat(targets.calorieFlags()).containsExactly(CalorieFlag.PACE_CAPPED);
    }

    @Test
    @DisplayName("PROG-04b: accepted changes never take the target below the CAL-4 floor")
    void neverBelowTheFloor() {
        PlanTargets targets = calculator.calculate(allStepsAnswered(), PLAN_DATE, -800);

        assertThat(targets.targetKcal()).isEqualTo(1500);
        assertThat(targets.calorieFlags()).contains(CalorieFlag.FLOOR_APPLIED);
    }
}
