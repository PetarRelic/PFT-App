package com.pftapp.domain.food;

import com.pftapp.domain.onboarding.Allergen;
import com.pftapp.domain.scan.Barcode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.Optional;
import java.util.OptionalDouble;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

class MyFoodTest {

    private static final MyFoodNutrients TORTILLA = new MyFoodNutrients(250, 32, 12, 3.2,
            OptionalDouble.empty(), OptionalDouble.of(3.2), OptionalDouble.of(7.5), OptionalDouble.of(1.1));

    private static MyFood tortilla(MyFoodNutrients values) {
        return new MyFood("4f1c", "Proteinska tortilja", values, OptionalDouble.of(40),
                Barcode.parse("8600043003055"), FoodCategory.GRAINS, Set.of(Allergen.GLUTEN), MyFoodSource.SCAN);
    }

    @Test
    @DisplayName("UFD-1: a valid my food has no problems")
    void valid() {
        assertThat(MyFood.problems("Proteinska tortilja", TORTILLA, OptionalDouble.of(40))).isEmpty();
    }

    @Test
    @DisplayName("UFD-1: the name is 1 to 80 characters")
    void name() {
        assertThat(MyFood.problems(" ", TORTILLA, OptionalDouble.empty())).containsExactly("name");
        assertThat(MyFood.problems("x".repeat(81), TORTILLA, OptionalDouble.empty())).containsExactly("name");
        assertThat(MyFood.problems(null, TORTILLA, OptionalDouble.empty())).containsExactly("name");
    }

    @Test
    @DisplayName("UFD-1: the serving is 1 to 1,000 g")
    void serving() {
        assertThat(MyFood.problems("Tortilja", TORTILLA, OptionalDouble.of(0.5))).containsExactly("servingG");
        assertThat(MyFood.problems("Tortilja", TORTILLA, OptionalDouble.of(1001))).containsExactly("servingG");
    }

    @Test
    @DisplayName("UFD-2: values are 0 or more and kcal at most 900")
    void ranges() {
        MyFoodNutrients negative = new MyFoodNutrients(-1, -2, 12, 3.2, OptionalDouble.of(-1),
                OptionalDouble.empty(), OptionalDouble.empty(), OptionalDouble.of(-0.1));
        MyFoodNutrients tooMuch = new MyFoodNutrients(901, 32, 12, 3.2,
                OptionalDouble.empty(), OptionalDouble.empty(), OptionalDouble.empty(), OptionalDouble.empty());

        assertThat(MyFood.problems("Tortilja", negative, OptionalDouble.empty()))
                .containsExactlyInAnyOrder("kcal", "proteinG", "fiberG", "saltG");
        assertThat(MyFood.problems("Tortilja", tooMuch, OptionalDouble.empty())).containsExactly("kcal");
    }

    @Test
    @DisplayName("UFD-2: protein + fat + carbs + fiber is at most 100 g")
    void atMostHundred() {
        MyFoodNutrients over = new MyFoodNutrients(400, 40, 20, 35, OptionalDouble.of(6),
                OptionalDouble.empty(), OptionalDouble.empty(), OptionalDouble.empty());

        assertThat(MyFood.problems("Tortilja", over, OptionalDouble.empty())).containsExactly("carbsG");
    }

    @Test
    @DisplayName("UFD-2: sugars are at most carbs, saturated fat at most fat")
    void partsOfMain() {
        MyFoodNutrients parts = new MyFoodNutrients(250, 32, 12, 3.2, OptionalDouble.empty(),
                OptionalDouble.of(4), OptionalDouble.of(13), OptionalDouble.empty());

        assertThat(MyFood.problems("Tortilja", parts, OptionalDouble.empty()))
                .containsExactlyInAnyOrder("sugarsG", "saturatedFatG");
    }

    @Test
    @DisplayName("UFD-2a: the SCN-a label adds up (248.8 kcal against 250)")
    void energyAddsUp() {
        assertThat(TORTILLA.energyAddsUp()).isTrue();
    }

    @Test
    @DisplayName("UFD-2a: more than 15% off does not add up")
    void energyOff() {
        MyFoodNutrients off = new MyFoodNutrients(300, 32, 12, 3.2,
                OptionalDouble.empty(), OptionalDouble.empty(), OptionalDouble.empty(), OptionalDouble.empty());

        assertThat(off.energyAddsUp()).isFalse();
    }

    @Test
    @DisplayName("UFD-2a: under 50 kcal, up to 10 kcal off adds up")
    void smallFood() {
        MyFoodNutrients light = new MyFoodNutrients(25, 1, 0, 3,
                OptionalDouble.of(1), OptionalDouble.empty(), OptionalDouble.empty(), OptionalDouble.empty());

        assertThat(light.energyAddsUp()).isTrue();
    }

    @Test
    @DisplayName("UFD-3: a my food is a food with the id my:<id>, its serving as a unit, the same name in both languages")
    void asFood() {
        Food food = tortilla(TORTILLA).toFood();

        assertThat(food.id()).isEqualTo("my:4f1c");
        assertThat(food.nameSr()).isEqualTo("Proteinska tortilja");
        assertThat(food.nameEn()).isEqualTo("Proteinska tortilja");
        assertThat(food.per100g()).isEqualTo(new Nutrients(250, 32, 12, 3.2, 0));
        assertThat(food.unit()).contains(new HouseholdUnit("porcija", "serving", 40));
        assertThat(food.allergens()).containsExactly(Allergen.GLUTEN);
        assertThat(food.category()).isEqualTo(FoodCategory.GRAINS);
        assertThat(food.source()).isEqualTo("mine:scan");
    }

    @Test
    @DisplayName("UFD-3: my: ids are told apart from catalogue ids")
    void ids() {
        assertThat(MyFood.idFrom("my:4f1c")).contains("4f1c");
        assertThat(MyFood.idFrom("chicken-breast")).isEqualTo(Optional.empty());
    }
}
