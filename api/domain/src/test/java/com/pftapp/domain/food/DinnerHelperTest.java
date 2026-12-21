package com.pftapp.domain.food;

import com.pftapp.domain.macros.CarbStyle;
import com.pftapp.domain.onboarding.Allergen;
import com.pftapp.domain.onboarding.DietType;
import com.pftapp.domain.onboarding.FoodChoice;
import com.pftapp.domain.onboarding.FoodGroup;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.EnumSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

/** DIN-1 to DIN-8 with the made-up sample foods D1 to D4, T1 and T2 of docs/specs/dinner-helper.md. */
class DinnerHelperTest {

    private static final Food CHICKEN = SampleMeals.food("chicken-breast", FoodCategory.POULTRY);
    private static final Food BEEF = SampleMeals.food("beef", FoodCategory.RED_MEAT);
    private static final Food PASTA = SampleMeals.food("pasta", FoodCategory.GRAINS, Allergen.GLUTEN);
    private static final Food CHEESE = SampleMeals.food("cheese", FoodCategory.DAIRY, Allergen.LACTOSE);

    static final MealOption D1 = dinner("D1", 390, 48, 14, 18, CHICKEN);
    static final MealOption D2 = dinner("D2", 562, 36, 22, 55, BEEF);
    static final MealOption D3 = dinner("D3", 540, 40, 12, 68, PASTA);
    static final MealOption D4 = dinner("D4", 428, 30, 28, 14, CHEESE);
    static final MealOption BREAKFAST_ONLY = new MealOption("B1", MealOrigin.RECIPE, "B1", "B1",
            Set.of(MealType.BREAKFAST), new Nutrients(300, 40, 5, 5, 0), List.of(CHICKEN));

    static final Food T1 = topUp("t1-posni-sir", FoodCategory.DAIRY, 81, 14, 1, 4, Allergen.LACTOSE);
    static final Food T2 = topUp("t2-greek-yogurt", FoodCategory.DAIRY, 70, 9, 2, 4, Allergen.LACTOSE);
    static final Food TUNA = topUp("t3-tuna", FoodCategory.FISH, 86, 19.4, 1, 0, Allergen.FISH);

    private static final List<MealOption> DINNERS = List.of(D1, D2, D3, D4, BREAKFAST_ONLY);
    private static final List<Food> TOP_UPS = List.of(T1, T2);
    private static final FoodChoice NO_FILTERS = choice(DietType.OMNIVORE, Set.of(), Set.of(), Set.of(), Set.of());

    /** Leaves D2 and D3, whose smallest portions are 281 and 270 kcal. */
    private static final FoodChoice SMALL_DINNERS_DISLIKED = choice(DietType.OMNIVORE, Set.of(), Set.of(),
            Set.of("chicken-breast", "cheese"), Set.of());

    private final DinnerHelper helper = new DinnerHelper();

    private static MealOption dinner(String id, double kcal, double protein, double fat, double carbs, Food food) {
        return new MealOption(id, MealOrigin.RECIPE, id, id, EnumSet.of(MealType.DINNER),
                new Nutrients(kcal, protein, fat, carbs, 0), List.of(food));
    }

    private static Food topUp(String id, FoodCategory category, double kcal, double protein, double fat, double carbs,
                              Allergen... allergens) {
        return new Food(id, id, id, category, new Nutrients(kcal, protein, fat, carbs, 0), Set.of(allergens),
                Optional.empty(), "label:test");
    }

    private static FoodChoice choice(DietType diet, Set<Allergen> allergies, Set<FoodGroup> groups, Set<String> foods,
                                     Set<String> exceptions) {
        return new FoodChoice(diet, allergies, groups, 4, CarbStyle.BALANCED, foods, exceptions);
    }

    /** Targets and a day total that leave exactly kcal, protein and carbs for dinner. */
    private DinnerSuggestion left(double kcal, double protein, double carbs, boolean lowCarb) {
        return left(kcal, protein, carbs, lowCarb, NO_FILTERS, TOP_UPS);
    }

    private DinnerSuggestion left(double kcal, double protein, double carbs, boolean lowCarb, FoodChoice choice,
                                  List<Food> topUps) {
        DayTarget target = new DayTarget(2000, 160, 70, 200, 1500, lowCarb);
        Nutrients outsideDinner = new Nutrients(2000 - kcal, 160 - protein, 0, 200 - carbs, 0);
        return helper.suggest(new DinnerRequest(DINNERS, topUps, new MealFilter(choice), target, outsideDinner));
    }

    private static List<String> ids(DinnerSuggestion suggestion) {
        return suggestion.dinners().stream().map(dinner -> dinner.option().id()).toList();
    }

    @Test
    @DisplayName("DIN-1: what is left is the day's targets minus everything outside the dinner slot")
    void din1() {
        DinnerSuggestion suggestion = left(700, 60, 120, false);

        assertThat(suggestion.left().kcal()).isCloseTo(700, within(1e-9));
        assertThat(suggestion.left().proteinG()).isCloseTo(60, within(1e-9));
        assertThat(suggestion.left().carbsG()).isCloseTo(120, within(1e-9));
    }

    @Test
    @DisplayName("DIN-2: only dinners that pass the filters are candidates")
    void din2() {
        FoodChoice noRedMeatNoGluten = choice(DietType.OMNIVORE, Set.of(Allergen.GLUTEN), Set.of(FoodGroup.RED_MEAT),
                Set.of(), Set.of());

        assertThat(ids(left(2000, 60, 200, false, noRedMeatNoGluten, TOP_UPS))).containsExactly("D1", "D4");
    }

    @Test
    @DisplayName("DIN-3: the largest portion from 0.5 to 1.5 servings, in steps of 0.25, within the kcal left")
    void din3() {
        DinnerSuggestion suggestion = left(700, 60, 200, false);

        assertThat(suggestion.dinners()).extracting(SuggestedDinner::servings).containsExactly(1.5, 1.25, 1.5);
        assertThat(left(150, 60, 200, false).dinners()).isEmpty();
    }

    @Test
    @DisplayName("DIN-4: ordered by protein covered, then by kcal, top 3 shown")
    void din4() {
        assertThat(ids(left(700, 60, 200, false))).containsExactly("D1", "D3", "D4");
    }

    @Test
    @DisplayName("DIN-a: balanced, 700 kcal and 60 g protein left")
    void dinA() {
        List<SuggestedDinner> dinners = left(700, 60, 200, false).dinners();

        assertThat(dinners.get(0).nutrients().kcal()).isCloseTo(585, within(1e-9));
        assertThat(dinners.get(0).nutrients().proteinG()).isCloseTo(72, within(1e-9));
        assertThat(dinners.get(0).topUps()).isEmpty();
        assertThat(dinners.get(1).nutrients().kcal()).isCloseTo(675, within(1e-9));
        assertThat(dinners.get(1).topUps()).as("a gap of 10 g gets no top-up").isEmpty();
        assertThat(dinners.get(2).nutrients().kcal()).isCloseTo(642, within(1e-9));
        TopUp topUp = dinners.get(2).topUps().getFirst();
        assertThat(topUp.food()).isEqualTo(T1);
        assertThat(topUp.grams()).isEqualTo(70);
        assertThat(topUp.nutrients().kcal()).isCloseTo(56.7, within(1e-9));
        assertThat(dinners.get(2).total().kcal()).isCloseTo(698.7, within(1e-9));
    }

    @Test
    @DisplayName("DIN-b: low carb, 650 kcal, 75 g protein and 25 g carbs left")
    void dinB() {
        DinnerSuggestion suggestion = left(650, 75, 25, true);
        List<SuggestedDinner> dinners = suggestion.dinners();

        assertThat(ids(suggestion)).containsExactly("D1", "D4", "D3");
        assertThat(dinners.get(0).servings()).isEqualTo(1.25);
        assertThat(dinners.get(0).topUps().getFirst().grams()).as("limited by carbs left").isEqualTo(60);
        assertThat(dinners.get(1).servings()).isEqualTo(1.5);
        assertThat(dinners.get(1).topUps()).as("8 kcal unused").isEmpty();
        assertThat(dinners.get(2).servings()).isEqualTo(1.0);
        assertThat(dinners.get(2).carbsOver()).isEqualTo(43);
        assertThat(dinners.get(2).topUps()).isEmpty();
    }

    @Test
    @DisplayName("DIN-5: a low-carb dinner over the carbs left comes after all that fit, with no top-up")
    void din5() {
        DinnerSuggestion suggestion = left(650, 75, 25, true, NO_FILTERS, List.of(TUNA));

        assertThat(suggestion.dinners().get(2).carbsOver()).isEqualTo(43);
        assertThat(suggestion.dinners().get(2).topUps()).as("even a carb-free top-up").isEmpty();
    }

    @Test
    @DisplayName("DIN-6: the top-up is the passing food with the most protein per kcal; carb-free foods are not limited by carbs")
    void din6() {
        FoodChoice fishDisliked = choice(DietType.OMNIVORE, Set.of(), Set.of(FoodGroup.FISH), Set.of(), Set.of());

        assertThat(left(700, 60, 200, false, NO_FILTERS, List.of(T1, T2, TUNA)).dinners().get(2).topUps().getFirst().food())
                .isEqualTo(TUNA);
        assertThat(left(700, 60, 200, false, fishDisliked, List.of(T1, T2, TUNA)).dinners().get(2).topUps().getFirst().food())
                .isEqualTo(T1);
        assertThat(left(200, 30, 0, true, NO_FILTERS, List.of(T1, TUNA)).light()).extracting(TopUp::food).containsExactly(TUNA);
    }

    @Test
    @DisplayName("DIN-6b: top-ups are filtered by diet, allergies and dislikes, a named exception beating its group")
    void din6b() {
        List<Food> all = List.of(T1, T2, TUNA);
        FoodChoice vegetarian = choice(DietType.VEGETARIAN, Set.of(), Set.of(), Set.of(), Set.of());
        FoodChoice lactose = choice(DietType.OMNIVORE, Set.of(Allergen.LACTOSE), Set.of(), Set.of(), Set.of());
        FoodChoice tunaOnly = choice(DietType.OMNIVORE, Set.of(), Set.of(FoodGroup.FISH), Set.of("t2-greek-yogurt"),
                Set.of("t3-tuna"));

        assertThat(left(200, 30, 200, false, vegetarian, all).light()).extracting(TopUp::food).containsExactly(T1, T2);
        assertThat(left(200, 30, 200, false, lactose, all).light()).extracting(TopUp::food).containsExactly(TUNA);
        assertThat(left(200, 30, 200, false, tunaOnly, all).light()).extracting(TopUp::food).containsExactly(T1, TUNA);
    }

    @Test
    @DisplayName("DIN-f: the top-up comes with its alternatives, each sized on its own")
    void dinF() {
        List<TopUp> topUps = left(700, 60, 200, false).dinners().get(2).topUps();

        assertThat(topUps).extracting(TopUp::food).containsExactly(T1, T2);
        assertThat(topUps.get(1).grams()).isEqualTo(80);
    }

    @Test
    @DisplayName("DIN-6a: at most 3 top-ups, and only those of 50 g or more")
    void din6a() {
        Food t4 = topUp("t4", FoodCategory.DAIRY, 60, 5, 1, 4, Allergen.LACTOSE);
        Food powder = topUp("t5-powder", FoodCategory.DAIRY, 352, 78, 2, 3, Allergen.LACTOSE);
        List<TopUp> topUps = left(700, 60, 200, false, NO_FILTERS, List.of(T1, T2, TUNA, powder, t4))
                .dinners().get(2).topUps();

        assertThat(topUps).extracting(TopUp::food).containsExactly(TUNA, T1, T2);
    }

    @Test
    @DisplayName("DIN-c: under 250 kcal left the helper suggests top-up foods alone")
    void dinC() {
        DinnerSuggestion suggestion = left(200, 30, 200, false);

        assertThat(suggestion.status()).isEqualTo(DinnerStatus.LIGHT);
        assertThat(suggestion.dinners()).isEmpty();
        assertThat(suggestion.light()).extracting(TopUp::food).containsExactly(T1, T2);
        assertThat(suggestion.light()).extracting(TopUp::grams).containsExactly(210.0, 280.0);
    }

    @Test
    @DisplayName("DIN-7: light dinner top-ups are at most 300 g and ordered by protein")
    void din7() {
        List<TopUp> light = left(240, 60, 200, false).light();

        assertThat(light).extracting(TopUp::grams).containsExactly(290.0, 300.0);
        assertThat(light).extracting(TopUp::food).containsExactly(T1, T2);
    }

    @Test
    @DisplayName("DIN-7a: when no dinner fits the helper falls back to the light list")
    void din7a() {
        DinnerSuggestion suggestion = left(260, 30, 200, false, SMALL_DINNERS_DISLIKED, TOP_UPS);

        assertThat(suggestion.status()).isEqualTo(DinnerStatus.LIGHT);
        assertThat(suggestion.light()).extracting(TopUp::grams).containsExactly(210.0, 300.0);
    }

    @Test
    @DisplayName("DIN-g: nothing fits and no top-up reaches 50 g")
    void dinG() {
        DinnerSuggestion suggestion = left(260, 0, 200, false, SMALL_DINNERS_DISLIKED, TOP_UPS);

        assertThat(suggestion.status()).isEqualTo(DinnerStatus.NOTHING_FITS);
        assertThat(suggestion.dinners()).isEmpty();
        assertThat(suggestion.light()).isEmpty();
    }

    @Test
    @DisplayName("DIN-d: at or over the calories, AT_TARGET and no suggestions")
    void dinD() {
        DinnerSuggestion suggestion = left(-40, 20, 20, false);

        assertThat(suggestion.status()).isEqualTo(DinnerStatus.AT_TARGET);
        assertThat(suggestion.dinners()).isEmpty();
        assertThat(suggestion.light()).isEmpty();
        assertThat(left(0, 20, 20, false).status()).isEqualTo(DinnerStatus.AT_TARGET);
    }

    @Test
    @DisplayName("DIN-8: with dinners that fit the status is SUGGESTIONS")
    void din8() {
        assertThat(left(700, 60, 200, false).status()).isEqualTo(DinnerStatus.SUGGESTIONS);
    }
}
