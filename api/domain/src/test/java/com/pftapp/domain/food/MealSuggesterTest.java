package com.pftapp.domain.food;

import com.pftapp.domain.macros.CarbStyle;
import com.pftapp.domain.onboarding.Allergen;
import com.pftapp.domain.onboarding.DietType;
import com.pftapp.domain.onboarding.FoodChoice;
import com.pftapp.domain.onboarding.FoodGroup;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Set;

import static com.pftapp.domain.food.SampleMeals.LIBRARY;
import static com.pftapp.domain.food.SampleMeals.M1;
import static com.pftapp.domain.food.SampleMeals.M2;
import static com.pftapp.domain.food.SampleMeals.M3;
import static com.pftapp.domain.food.SampleMeals.M4;
import static com.pftapp.domain.food.SampleMeals.M5;
import static org.assertj.core.api.Assertions.assertThat;

class MealSuggesterTest {

    /** CAL-A balanced: 2210 kcal, 162 g protein, 252 g carbs, floor 1500, 4 meals (552.5 kcal a slot). */
    private static final DayTarget CAL_A = new DayTarget(2210, 162, 61, 252, 1500, false);
    private static final DayTarget CAL_A_LOW_CARB = new DayTarget(2210, 162, 138, 122, 1500, true);

    private final MealSuggester suggester = new MealSuggester();

    private static FoodChoice choice(DietType diet, Set<Allergen> allergies, Set<FoodGroup> groups, Set<String> exceptions) {
        return new FoodChoice(diet, allergies, groups, 4, CarbStyle.BALANCED, Set.of(), exceptions);
    }

    private static final FoodChoice NO_FILTERS = choice(DietType.OMNIVORE, Set.of(), Set.of(), Set.of());

    private Suggestions emptyDay(FoodChoice choice, MealType type) {
        return suggester.suggest(new SuggestionRequest(LIBRARY, new MealFilter(choice), type, CAL_A, 4, Nutrients.NONE, true));
    }

    private Suggestions dayWith(DayTarget target, MealType type, MealOption... planned) {
        Nutrients total = Nutrients.NONE;
        for (MealOption meal : planned) {
            total = total.plus(meal.perServing());
        }
        return suggester.suggest(new SuggestionRequest(LIBRARY, new MealFilter(NO_FILTERS), type, target, 4, total, false));
    }

    private static List<MealOption> options(List<SuggestedMeal> meals) {
        return meals.stream().map(SuggestedMeal::option).toList();
    }

    @Test
    @DisplayName("MEAL-e: an empty day suggests meals within ±20% of the slot budget, protein per 100 kcal first")
    void mealE() {
        assertThat(options(emptyDay(NO_FILTERS, MealType.LUNCH).top())).containsExactly(M2, M3, M5);
    }

    @Test
    @DisplayName("MEAL-f: with 391 kcal left, fill-up suggests what fits, protein per 100 kcal first")
    void mealF() {
        assertThat(options(dayWith(CAL_A, MealType.SNACK, M1, M2, M3, M4).top())).containsExactly(M4, M1);
    }

    @Test
    @DisplayName("MEAL-k: after a template with M1 and M2, dinner uses fill-up: all fit under 1243 kcal")
    void mealK() {
        Suggestions dinner = dayWith(CAL_A, MealType.DINNER, M1, M2);

        assertThat(options(dinner.top())).containsExactly(M4, M1, M2, M3, M5);
    }

    @Test
    @DisplayName("MEAL-g: fish disliked with canned tuna allowed keeps M3 in the slot")
    void mealG() {
        assertThat(options(emptyDay(choice(DietType.OMNIVORE, Set.of(), Set.of(FoodGroup.FISH), Set.of("tuna-water")),
                MealType.LUNCH).top())).containsExactly(M2, M3, M5);
    }

    @Test
    @DisplayName("MEAL-h: fish disliked skips M3")
    void mealH() {
        assertThat(options(emptyDay(choice(DietType.OMNIVORE, Set.of(), Set.of(FoodGroup.FISH), Set.of()),
                MealType.LUNCH).top())).containsExactly(M2, M5);
    }

    @Test
    @DisplayName("MEAL-n: lactose gives M2, M3, M5")
    void mealN() {
        assertThat(options(emptyDay(choice(DietType.OMNIVORE, Set.of(Allergen.LACTOSE), Set.of(), Set.of()),
                MealType.LUNCH).top())).containsExactly(M2, M3, M5);
    }

    @Test
    @DisplayName("MEAL-o: gluten gives M2, M3")
    void mealO() {
        assertThat(options(emptyDay(choice(DietType.OMNIVORE, Set.of(Allergen.GLUTEN), Set.of(), Set.of()),
                MealType.LUNCH).top())).containsExactly(M2, M3);
    }

    @Test
    @DisplayName("MEAL-p: a fish allergy with a canned tuna exception gives M2, M5")
    void mealP() {
        assertThat(options(emptyDay(choice(DietType.OMNIVORE, Set.of(Allergen.FISH), Set.of(FoodGroup.FISH),
                Set.of("tuna-water")), MealType.LUNCH).top())).containsExactly(M2, M5);
    }

    @Test
    @DisplayName("MEAL-m: vegetarian leaves the slot empty with NO_MATCH, closest first: M1")
    void mealM() {
        Suggestions lunch = emptyDay(choice(DietType.VEGETARIAN, Set.of(), Set.of(), Set.of()), MealType.LUNCH);

        assertThat(lunch.top()).isEmpty();
        assertThat(lunch.noMatch()).isTrue();
        assertThat(options(lunch.closest()).getFirst()).isEqualTo(M1);
        assertThat(lunch.dislikesRemovedSome()).isFalse();
    }

    @Test
    @DisplayName("SUG-6: no match says when dislikes removed meals of that type")
    void sug6() {
        FoodChoice strict = new FoodChoice(DietType.VEGETARIAN, Set.of(), Set.of(FoodGroup.DAIRY), 4, CarbStyle.BALANCED,
                Set.of(), Set.of());

        Suggestions lunch = emptyDay(strict, MealType.LUNCH);

        assertThat(lunch.noMatch()).isTrue();
        assertThat(lunch.dislikesRemovedSome()).isTrue();
    }

    @Test
    @DisplayName("SUG-3: snacks always use fill-up, even on an empty day")
    void sug3Snacks() {
        assertThat(options(emptyDay(NO_FILTERS, MealType.SNACK).top())).containsExactly(M4, M1, M2, M3, M5);
    }

    @Test
    @DisplayName("SUG-3: only meals of that meal type are suggested")
    void sug3MealType() {
        MealOption breakfastOnly = new MealOption("B", MealOrigin.RECIPE, "B", "B", Set.of(MealType.BREAKFAST),
                M2.perServing(), M2.foods());
        Suggestions lunch = suggester.suggest(new SuggestionRequest(List.of(breakfastOnly, M3), new MealFilter(NO_FILTERS),
                MealType.LUNCH, CAL_A, 4, Nutrients.NONE, true));

        assertThat(options(lunch.top())).containsExactly(M3);
    }

    @Test
    @DisplayName("SUG-3: my meals that fit come first")
    void sug3MineFirst() {
        MealOption myM5 = SampleMeals.mine(M5);
        Suggestions lunch = suggester.suggest(new SuggestionRequest(List.of(M2, M3, myM5), new MealFilter(NO_FILTERS),
                MealType.LUNCH, CAL_A, 4, Nutrients.NONE, true));

        assertThat(options(lunch.top())).containsExactly(myM5, M2, M3);
    }

    @Test
    @DisplayName("SUG-3: at most 5 suggestions")
    void sug3AtMostFive() {
        List<MealOption> many = new java.util.ArrayList<>(LIBRARY);
        many.add(new MealOption("M6", MealOrigin.RECIPE, "M6", "M6", Set.of(MealType.SNACK), M4.perServing(), M4.foods()));
        Suggestions snack = suggester.suggest(new SuggestionRequest(many, new MealFilter(NO_FILTERS), MealType.SNACK,
                CAL_A, 4, Nutrients.NONE, true));

        assertThat(snack.top()).hasSize(5);
        assertThat(snack.all()).hasSize(6);
    }

    @Test
    @DisplayName("SUG-4: show all tags each meal Fits or +N kcal over what is left")
    void sug4() {
        Suggestions snack = dayWith(CAL_A, MealType.SNACK, M1, M2, M3, M4);

        assertThat(snack.all()).extracting(meal -> meal.option().id(), SuggestedMeal::fits, SuggestedMeal::kcalOver)
                .containsExactly(
                        org.assertj.core.groups.Tuple.tuple("M4", true, 0),
                        org.assertj.core.groups.Tuple.tuple("M1", true, 0),
                        org.assertj.core.groups.Tuple.tuple("M2", false, 204),
                        org.assertj.core.groups.Tuple.tuple("M3", false, 194),
                        org.assertj.core.groups.Tuple.tuple("M5", false, 227));
    }

    @Test
    @DisplayName("SUG-5 (MEAL-14): low carb lists meals over the carbs left after the ones that fit, with +N g carbs")
    void sug5() {
        Suggestions dinner = dayWith(CAL_A_LOW_CARB, MealType.DINNER, M2);

        assertThat(options(dinner.top())).containsExactly(M4, M1, M3, M2, M5);
        assertThat(dinner.all()).filteredOn(meal -> meal.option() == M2)
                .singleElement().extracting(SuggestedMeal::carbsOver).isEqualTo(18);
        assertThat(dinner.all()).filteredOn(meal -> meal.option() == M4)
                .singleElement().extracting(SuggestedMeal::carbsOver).isEqualTo(0);
    }

    @Test
    @DisplayName("SUG-1: 3 meals is breakfast, lunch, dinner; 4 adds a snack; 5 adds two snacks")
    void sug1() {
        assertThat(MealSlots.forMealsPerDay(3)).containsExactly(MealType.BREAKFAST, MealType.LUNCH, MealType.DINNER);
        assertThat(MealSlots.forMealsPerDay(4)).containsExactly(MealType.BREAKFAST, MealType.LUNCH, MealType.DINNER,
                MealType.SNACK);
        assertThat(MealSlots.forMealsPerDay(5)).containsExactly(MealType.BREAKFAST, MealType.LUNCH, MealType.DINNER,
                MealType.SNACK, MealType.SNACK);
    }
}
