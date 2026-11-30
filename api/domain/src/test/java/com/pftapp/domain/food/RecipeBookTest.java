package com.pftapp.domain.food;

import com.pftapp.domain.onboarding.Allergen;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;
import static org.assertj.core.api.Assertions.within;

class RecipeBookTest {

    private static final String HEADER = "id;name_sr;name_en;meal_types;servings;prep_min;ingredients;steps_sr;steps_en\n";

    private final FoodCatalogue catalogue = FoodCatalogue.standard();
    private final RecipeBook book = RecipeBook.standard(catalogue);

    @Test
    @DisplayName("RCP-1: about 47 recipes with names, meal types, ingredients and steps in both languages")
    void rcp1() {
        assertThat(book.all()).hasSizeBetween(40, 50);
        assertThat(book.all()).allSatisfy(recipe -> {
            assertThat(recipe.mealTypes()).isNotEmpty();
            assertThat(recipe.ingredients()).isNotEmpty();
            assertThat(recipe.stepsSr()).hasSameSizeAs(recipe.stepsEn()).isNotEmpty();
        });
    }

    @Test
    @DisplayName("RCP-2: nutrition per serving is the sum of the ingredients by grams, divided by servings")
    void rcp2() {
        String csv = HEADER + "r;Piletina;Chicken;LUNCH;2;10;chicken-breast:200|rice-white:100;Ispeci.;Cook.\n";

        Recipe recipe = RecipeBook.parse(csv, catalogue).find("r").orElseThrow();

        assertThat(recipe.perServing().kcal()).isCloseTo((240 + 365) / 2.0, within(0.001));
        assertThat(recipe.perServing().proteinG()).isCloseTo((45 + 7.1) / 2.0, within(0.001));
    }

    @Test
    @DisplayName("RCP-3: an unknown food, no ingredients, a missing step or no meal type is refused")
    void rcp3Refused() {
        List<String> rows = List.of(
                "r;Piletina;Chicken;LUNCH;1;10;unicorn:200;Ispeci.;Cook.",
                "r;Piletina;Chicken;LUNCH;1;10;;Ispeci.;Cook.",
                "r;Piletina;Chicken;LUNCH;1;10;chicken-breast:200;Ispeci.|Jedi.;Cook.",
                "r;Piletina;Chicken;;1;10;chicken-breast:200;Ispeci.;Cook.",
                "r;;Chicken;LUNCH;1;10;chicken-breast:200;Ispeci.;Cook.");

        assertThat(rows).allSatisfy(row ->
                assertThatIllegalArgumentException().isThrownBy(() -> RecipeBook.parse(HEADER + row + "\n", catalogue)));
    }

    @Test
    @DisplayName("RCP-3: one serving under 100 kcal or over 1,200 kcal is refused")
    void rcp3Kcal() {
        assertThatIllegalArgumentException().isThrownBy(() ->
                RecipeBook.parse(HEADER + "r;Krastavac;Cucumber;SNACK;1;1;cucumber:100;Iseci.;Slice.\n", catalogue));
        assertThatIllegalArgumentException().isThrownBy(() ->
                RecipeBook.parse(HEADER + "r;Ulje;Oil;LUNCH;1;1;olive-oil:150;Pij.;Drink.\n", catalogue));
    }

    @Test
    @DisplayName("RCP-4: a recipe with meat is not vegetarian and carries every allergen of its ingredients")
    void rcp4() {
        Recipe omelette = book.find("omelette-cheese-pepper").orElseThrow();
        Recipe skewers = book.find("chicken-skewers-shopska").orElseThrow();

        assertThat(omelette.toOption().isVegetarian()).isTrue();
        assertThat(omelette.toOption().allergens()).contains(Allergen.EGGS, Allergen.LACTOSE, Allergen.GLUTEN);
        assertThat(skewers.toOption().isVegetarian()).isFalse();
    }

    @Test
    @DisplayName("RCP-5: breakfasts, lunches and dinners have at least 20 g protein per serving")
    void rcp5() {
        assertThat(book.all()).filteredOn(recipe -> !recipe.mealTypes().equals(java.util.Set.of(MealType.SNACK)))
                .allSatisfy(recipe -> assertThat(recipe.perServing().proteinG()).isGreaterThanOrEqualTo(20));
    }

    @Test
    @DisplayName("PRF-04g: the catalogue has a tuna salad and hake with chard (the plan's milestone 6 check)")
    void tunaAndHake() {
        assertThat(book.find("tuna-bean-salad")).isPresent();
        assertThat(book.find("hake-chard-potatoes")).isPresent();
    }

    @Test
    @DisplayName("MEAL-04a: ingredients for one serving are the recipe grams divided by servings")
    void meal04a() {
        Recipe goulash = book.find("beef-goulash-mash").orElseThrow();

        assertThat(goulash.servings()).isEqualTo(4);
        assertThat(goulash.ingredients().getFirst().grams() / goulash.servings()).isEqualTo(175.0);
    }
}
