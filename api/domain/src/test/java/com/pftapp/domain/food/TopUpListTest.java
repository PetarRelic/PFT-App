package com.pftapp.domain.food;

import com.pftapp.domain.macros.CarbStyle;
import com.pftapp.domain.onboarding.DietType;
import com.pftapp.domain.onboarding.FoodChoice;
import com.pftapp.domain.onboarding.FoodGroup;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class TopUpListTest {

    private static final FoodCatalogue CATALOGUE = FoodCatalogue.standard();

    @Test
    @DisplayName("DIN-6b: the top-up foods are posni sir, zrnasti sir 1%, Greek yogurt, turkey ham, canned tuna and egg")
    void din6b() {
        assertThat(TopUpList.standard(CATALOGUE).foods()).extracting(Food::id).containsExactlyInAnyOrder(
                "cottage-cheese", "cottage-cheese-1", "greek-yogurt", "turkey-ham", "tuna-water", "egg");
    }

    @Test
    @DisplayName("DIN-6b: with fish disliked and canned tuna allowed the order is tuna, posni sir, turkey ham, Greek yogurt, zrnasti sir, egg")
    void din6bPetarsOrder() {
        FoodChoice petar = new FoodChoice(DietType.OMNIVORE, Set.of(), Set.of(FoodGroup.FISH), 4, CarbStyle.LOW_CARB,
                Set.of(), Set.of("tuna-water"));
        TopUpFoods foods = new TopUpFoods(TopUpList.standard(CATALOGUE).foods(), new MealFilter(petar), true);

        assertThat(foods.ordered()).extracting(Food::id).containsExactly(
                "tuna-water", "cottage-cheese", "turkey-ham", "greek-yogurt", "cottage-cheese-1", "egg");
    }

    @Test
    @DisplayName("DIN-6b: an id that is not in the catalogue is refused")
    void unknownId() {
        assertThatThrownBy(() -> TopUpList.parse("# top-ups\nid\nno-such-food\n", CATALOGUE))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("no-such-food");
    }
}
