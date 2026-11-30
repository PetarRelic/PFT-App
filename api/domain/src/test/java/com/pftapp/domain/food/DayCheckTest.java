package com.pftapp.domain.food;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;

import static com.pftapp.domain.food.SampleMeals.M1;
import static com.pftapp.domain.food.SampleMeals.M2;
import static com.pftapp.domain.food.SampleMeals.M3;
import static com.pftapp.domain.food.SampleMeals.M4;
import static com.pftapp.domain.food.SampleMeals.M5;
import static org.assertj.core.api.Assertions.assertThat;

class DayCheckTest {

    private static final DayTarget CAL_A = new DayTarget(2210, 162, 61, 252, 1500, false);
    /** CAL-B: female, 1580 kcal, 136 g protein, floor 1200. */
    private static final DayTarget CAL_B = new DayTarget(1580, 136, 44, 160, 1200, false);

    private static Nutrients sum(Nutrients... parts) {
        Nutrients total = Nutrients.NONE;
        for (Nutrients part : parts) {
            total = total.plus(part);
        }
        return total;
    }

    @Test
    @DisplayName("MEAL-a: 1819 kcal is ROOM_LEFT with 391 kcal left; 145 g protein is LOW_PROTEIN, 17 g missing")
    void mealA() {
        DayIntake day = DayCheck.of(CAL_A, sum(M1.perServing(), M2.perServing(), M3.perServing(), M4.perServing()));

        assertThat(day.kcal()).isEqualTo(1819);
        assertThat(day.status()).contains(IntakeStatus.ROOM_LEFT);
        assertThat(day.kcalLeft()).isEqualTo(391);
        assertThat(day.proteinG()).isEqualTo(145);
        assertThat(day.proteinMissingG()).hasValue(17);
    }

    @Test
    @DisplayName("MEAL-b: M2 at 1.5 portions gives 2117 kcal IN_WINDOW, 94 kcal left, 168 g protein")
    void mealB() {
        DayIntake day = DayCheck.of(CAL_A, sum(M1.perServing(), M2.perServing().times(1.5), M3.perServing(), M4.perServing()));

        assertThat(day.kcal()).isEqualTo(2117);
        assertThat(day.status()).contains(IntakeStatus.IN_WINDOW);
        assertThat(day.kcalLeft()).isEqualTo(94);
        assertThat(day.proteinG()).isEqualTo(168);
        assertThat(day.proteinMissingG()).isEmpty();
    }

    @Test
    @DisplayName("MEAL-c: adding M5 gives 2437 kcal, OVER_TARGET by 227 kcal")
    void mealC() {
        DayIntake day = DayCheck.of(CAL_A,
                sum(M1.perServing(), M2.perServing(), M3.perServing(), M4.perServing(), M5.perServing()));

        assertThat(day.kcal()).isEqualTo(2437);
        assertThat(day.status()).contains(IntakeStatus.OVER_TARGET);
        assertThat(day.kcalOver()).isEqualTo(227);
        assertThat(day.kcalLeft()).isZero();
    }

    @Test
    @DisplayName("MEAL-d: CAL-B with M3 and M4 is 852 kcal, UNDER_FLOOR")
    void mealD() {
        DayIntake day = DayCheck.of(CAL_B, sum(M3.perServing(), M4.perServing()));

        assertThat(day.kcal()).isEqualTo(852);
        assertThat(day.status()).contains(IntakeStatus.UNDER_FLOOR);
    }

    @Test
    @DisplayName("POL-1: a day that is not complete yet is never UNDER_FLOOR, it has room left")
    void pol1Incomplete() {
        DayIntake day = DayCheck.of(CAL_B, sum(M3.perServing(), M4.perServing()), DayCheck.Completeness.OPEN);

        assertThat(day.status()).contains(IntakeStatus.ROOM_LEFT);
        assertThat(day.kcalLeft()).isPositive();
    }

    @Test
    @DisplayName("POL-1: a complete day below the floor is UNDER_FLOOR")
    void pol1Complete() {
        DayIntake day = DayCheck.of(CAL_B, sum(M3.perServing(), M4.perServing()), DayCheck.Completeness.COMPLETE);

        assertThat(day.status()).contains(IntakeStatus.UNDER_FLOOR);
    }

    @Test
    @DisplayName("DAY-2: an empty day shows no status")
    void day2Empty() {
        assertThat(DayCheck.of(CAL_A, Nutrients.NONE).status()).isEmpty();
    }

    @Test
    @DisplayName("DAY-2: the window starts at the floor when target minus 300 is below it")
    void day2WindowFloor() {
        DayTarget low = new DayTarget(1600, 120, 44, 160, 1500, false);

        assertThat(DayCheck.of(low, new Nutrients(1450, 120, 40, 150, 0)).status()).contains(IntakeStatus.UNDER_FLOOR);
        assertThat(DayCheck.of(low, new Nutrients(1500, 120, 40, 150, 0)).status()).contains(IntakeStatus.IN_WINDOW);
    }

    @Test
    @DisplayName("MEAL-4: portions are 0.5 to 2.0 in steps of 0.25")
    void meal4() {
        assertThat(List.of(0.5, 0.75, 1.0, 1.25, 2.0)).allMatch(Portion::isValid);
        assertThat(List.of(0.25, 0.6, 2.25, 0.0)).noneMatch(Portion::isValid);
    }

    @Test
    @DisplayName("MEAL-4: all nutrients scale linearly")
    void meal4Scaling() {
        assertThat(M2.perServing().times(0.5)).isEqualTo(new Nutrients(297.5, 22.5, 7.5, 35, 0));
    }

    @Test
    @DisplayName("DAY-1: single foods take 1 to 2,000 g")
    void day1Grams() {
        assertThat(List.of(1.0, 150.0, 2000.0)).allMatch(Portion::isValidGrams);
        assertThat(List.of(0.0, 0.5, 2001.0)).noneMatch(Portion::isValidGrams);
    }

    @Test
    @DisplayName("DAY-3: plan from 7 days back to 7 days ahead; eaten only up to today")
    void day3() {
        LocalDate today = LocalDate.of(2026, 12, 10);

        assertThat(MealDays.canPlan(today.plusDays(7), today)).isTrue();
        assertThat(MealDays.canPlan(today.plusDays(8), today)).isFalse();
        assertThat(MealDays.canPlan(today.minusDays(7), today)).isTrue();
        assertThat(MealDays.canPlan(today.minusDays(8), today)).isFalse();
        assertThat(MealDays.canEat(today, today)).isTrue();
        assertThat(MealDays.canEat(today.plusDays(1), today)).isFalse();
    }

    @Test
    @DisplayName("DAY-7: a day is food logged when what was eaten is at least half the day's target")
    void day7() {
        assertThat(FoodLogRules.isLogged(1105, 2210)).isTrue();
        assertThat(FoodLogRules.isLogged(1104, 2210)).isFalse();
        assertThat(FoodLogRules.isLogged(0, 2210)).isFalse();
    }

    @Test
    @DisplayName("PROG-03e: a day is on target when what was eaten is within 10% of the target, either way")
    void prog03e() {
        assertThat(FoodLogRules.isOnTarget(1989, 2210)).isTrue();
        assertThat(FoodLogRules.isOnTarget(2431, 2210)).isTrue();
        assertThat(FoodLogRules.isOnTarget(1988, 2210)).isFalse();
        assertThat(FoodLogRules.isOnTarget(2432, 2210)).isFalse();
    }

    @Test
    @DisplayName("MEAL-l: a my meal of 100 g chicken breast and 50 g dry rice sums the library foods, tagged mine")
    void mealL() {
        FoodCatalogue catalogue = FoodCatalogue.standard();
        Food chicken = catalogue.find("chicken-breast").orElseThrow();
        Food rice = catalogue.find("rice-white").orElseThrow();

        MyMeal meal = new MyMeal("id-1", "Piletina i pirinač", Set.of(MealType.LUNCH),
                List.of(new Ingredient(chicken, 100), new Ingredient(rice, 50)));

        assertThat(meal.perServing()).isEqualTo(chicken.forGrams(100).plus(rice.forGrams(50)));
        assertThat(meal.toOption().isMine()).isTrue();
    }

    @Test
    @DisplayName("MEAL-09a: a my meal needs a name, a meal type and 1 to 20 ingredients of 1 to 2,000 g")
    void meal09a() {
        Food chicken = FoodCatalogue.standard().find("chicken-breast").orElseThrow();
        List<Ingredient> one = List.of(new Ingredient(chicken, 100));

        assertThat(MyMeal.problems("Piletina", Set.of(MealType.LUNCH), one)).isEmpty();
        assertThat(MyMeal.problems(" ", Set.of(MealType.LUNCH), one)).containsExactly("name");
        assertThat(MyMeal.problems("Piletina", Set.of(), one)).containsExactly("mealTypes");
        assertThat(MyMeal.problems("Piletina", Set.of(MealType.LUNCH), List.of())).containsExactly("ingredients");
        assertThat(MyMeal.problems("Piletina", Set.of(MealType.LUNCH), List.of(new Ingredient(chicken, 0))))
                .containsExactly("ingredients");
        assertThat(MyMeal.problems("x".repeat(61), Set.of(MealType.LUNCH), one)).containsExactly("name");
    }
}
