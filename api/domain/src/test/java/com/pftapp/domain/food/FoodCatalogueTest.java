package com.pftapp.domain.food;

import com.pftapp.domain.onboarding.Allergen;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

class FoodCatalogueTest {

    private static final String HEADER = "id;name_sr;name_en;group;kcal;protein;fat;carbs;fiber;allergens;unit;source\n";

    private final FoodCatalogue catalogue = FoodCatalogue.standard();

    @Test
    @DisplayName("FOOD-1: about 150 foods, each with names in both languages and a source")
    void food1() {
        assertThat(catalogue.all()).hasSizeGreaterThanOrEqualTo(150);
        assertThat(catalogue.all()).allSatisfy(food -> {
            assertThat(food.nameSr()).isNotBlank();
            assertThat(food.nameEn()).isNotBlank();
            assertThat(food.source()).matches("usda:\\d+|label:.+");
        });
    }

    @Test
    @DisplayName("FOOD-1: values are per 100 g and scale by grams")
    void food1Scaling() {
        Food chicken = catalogue.find("chicken-breast").orElseThrow();

        Nutrients forOneFifty = chicken.forGrams(150);

        assertThat(forOneFifty.kcal()).isEqualTo(180.0);
        assertThat(forOneFifty.proteinG()).isEqualTo(33.75);
    }

    @Test
    @DisplayName("FOOD-1: a household unit gives the grams of one piece")
    void food1Unit() {
        assertThat(catalogue.find("egg").orElseThrow().unit()).hasValueSatisfying(unit -> {
            assertThat(unit.nameEn()).isEqualTo("egg");
            assertThat(unit.grams()).isEqualTo(50);
        });
        assertThat(catalogue.find("chicken-breast").orElseThrow().unit()).isEmpty();
    }

    @Test
    @DisplayName("FOOD-2: canned tuna is in the fish group")
    void food2() {
        assertThat(catalogue.find("tuna-water").orElseThrow().category()).isEqualTo(FoodCategory.FISH);
    }

    @Test
    @DisplayName("FOOD-4: no id repeats")
    void food4UniqueIds() {
        assertThat(catalogue.all().stream().map(Food::id).toList()).doesNotHaveDuplicates();
    }

    @Test
    @DisplayName("FOOD-4: a repeated id is refused")
    void food4RepeatedId() {
        String row = "x;Jaje;Egg;EGGS;143;12.6;9.5;0.7;0;EGGS;;usda:1\n";

        assertThatIllegalArgumentException().isThrownBy(() -> FoodCatalogue.parse(HEADER + row + row));
    }

    @Test
    @DisplayName("FOOD-4: a missing name, unknown group or allergen, or missing source is refused")
    void food4Refused() {
        List<String> rows = List.of(
                "x;;Egg;EGGS;143;12.6;9.5;0.7;0;EGGS;;usda:1",
                "x;Jaje;Egg;BIRDS;143;12.6;9.5;0.7;0;EGGS;;usda:1",
                "x;Jaje;Egg;EGGS;143;12.6;9.5;0.7;0;PEANUTS;;usda:1",
                "x;Jaje;Egg;EGGS;143;12.6;9.5;0.7;0;EGGS;;",
                "x;Jaje;Egg;EGGS;143;12.6;9.5;0.7;0;EGGS;;wikipedia");

        assertThat(rows).allSatisfy(row ->
                assertThatIllegalArgumentException().isThrownBy(() -> FoodCatalogue.parse(HEADER + row + "\n")));
    }

    @Test
    @DisplayName("FOOD-4: a negative value or more than 100 g of nutrients in 100 g is refused")
    void food4Amounts() {
        assertThatIllegalArgumentException().isThrownBy(() ->
                FoodCatalogue.parse(HEADER + "x;Jaje;Egg;EGGS;143;-1;9.5;0.7;0;;;usda:1\n"));
        assertThatIllegalArgumentException().isThrownBy(() ->
                FoodCatalogue.parse(HEADER + "x;Ulje;Oil;FATS_OILS;900;1;100;0;0;;;usda:1\n"));
    }

    @Test
    @DisplayName("FOOD-4: kcal more than 15% off 4P + 4C + 9F + 2 fiber is refused")
    void food4KcalCheck() {
        assertThatIllegalArgumentException().isThrownBy(() ->
                FoodCatalogue.parse(HEADER + "x;Jaje;Egg;EGGS;180;12.6;9.5;0.7;0;;;usda:1\n"));
        assertThat(FoodCatalogue.parse(HEADER + "x;Jaje;Egg;EGGS;143;12.6;9.5;0.7;0;;;usda:1\n").all()).hasSize(1);
    }

    @Test
    @DisplayName("FOOD-4: foods under 50 kcal are checked to within 10 kcal")
    void food4SmallFoods() {
        assertThat(FoodCatalogue.parse(HEADER + "x;Limun;Lemon juice;FRUIT;22;0.4;0.2;6.6;0.3;;;usda:1\n").all()).hasSize(1);
        assertThatIllegalArgumentException().isThrownBy(() ->
                FoodCatalogue.parse(HEADER + "x;Sirće;Vinegar;OTHER;21;0;0;0.9;0;;;usda:1\n"));
    }

    @Test
    @DisplayName("FOOD-4: every food in the real catalogue passes the kcal check")
    void food4Standard() {
        assertThat(catalogue.all()).allSatisfy(food -> assertThat(KcalCheck.passes(food.per100g())).isTrue());
    }

    @Test
    @DisplayName("FOOD-5: dairy carries lactose and wheat bread carries gluten")
    void food5() {
        assertThat(catalogue.all()).filteredOn(food -> food.category() == FoodCategory.DAIRY)
                .allSatisfy(food -> assertThat(food.allergens()).contains(Allergen.LACTOSE));
        assertThat(catalogue.find("bread-wholegrain").orElseThrow().allergens()).contains(Allergen.GLUTEN);
        assertThat(catalogue.find("egg-noodles").orElseThrow().allergens()).contains(Allergen.GLUTEN, Allergen.EGGS);
    }

    @Test
    @DisplayName("FOOD-6: search ignores case, Serbian accents and word order")
    void food6() {
        assertThat(catalogue.search("cevapi")).extracting(Food::id).containsExactly("cevapi-raw");
        assertThat(catalogue.search("SIR MLADI")).extracting(Food::id).containsExactly("mladi-sir");
        assertThat(catalogue.search("tuna")).extracting(Food::id).contains("tuna-water", "tuna-oil");
    }

    @Test
    @DisplayName("FOOD-6: names that start with the search come first, up to 20 results, 2 letters needed")
    void food6Order() {
        assertThat(catalogue.search("jaje").getFirst().id()).isEqualTo("egg");
        assertThat(catalogue.search("a")).isEmpty();
        assertThat(catalogue.search("ra")).hasSizeLessThanOrEqualTo(20);
    }
}
