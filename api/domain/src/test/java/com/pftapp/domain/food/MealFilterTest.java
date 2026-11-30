package com.pftapp.domain.food;

import com.pftapp.domain.macros.CarbStyle;
import com.pftapp.domain.onboarding.Allergen;
import com.pftapp.domain.onboarding.DietType;
import com.pftapp.domain.onboarding.FoodChoice;
import com.pftapp.domain.onboarding.FoodGroup;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.Set;

import static com.pftapp.domain.food.SampleMeals.LIBRARY;
import static com.pftapp.domain.food.SampleMeals.M1;
import static com.pftapp.domain.food.SampleMeals.M2;
import static com.pftapp.domain.food.SampleMeals.M3;
import static com.pftapp.domain.food.SampleMeals.M4;
import static com.pftapp.domain.food.SampleMeals.M5;
import static org.assertj.core.api.Assertions.assertThat;

class MealFilterTest {

    private static FoodChoice choice(DietType diet, Set<Allergen> allergies, Set<FoodGroup> groups,
                                     Set<String> foods, Set<String> exceptions) {
        return new FoodChoice(diet, allergies, groups, 4, CarbStyle.BALANCED, foods, exceptions);
    }

    private static FoodChoice dislikes(Set<FoodGroup> groups, Set<String> foods, Set<String> exceptions) {
        return choice(DietType.OMNIVORE, Set.of(), groups, foods, exceptions);
    }

    private static java.util.List<MealOption> passing(FoodChoice choice) {
        MealFilter filter = new MealFilter(choice);
        return LIBRARY.stream().filter(filter::passes).toList();
    }

    @Test
    @DisplayName("MEAL-g: fish disliked with canned tuna as an exception keeps the tuna meal")
    void mealG() {
        assertThat(passing(dislikes(Set.of(FoodGroup.FISH), Set.of(), Set.of("tuna-water")))).contains(M3);
    }

    @Test
    @DisplayName("MEAL-h: fish disliked with no exception skips the tuna meal")
    void mealH() {
        assertThat(passing(dislikes(Set.of(FoodGroup.FISH), Set.of(), Set.of()))).containsExactly(M1, M2, M4, M5);
    }

    @Test
    @DisplayName("MEAL-i: canned tuna disliked as a single food skips the tuna meal")
    void mealI() {
        assertThat(passing(dislikes(Set.of(), Set.of("tuna-water"), Set.of()))).containsExactly(M1, M2, M4, M5);
    }

    @Test
    @DisplayName("MEAL-j: no dislikes keeps every meal")
    void mealJ() {
        assertThat(passing(dislikes(Set.of(), Set.of(), Set.of()))).containsExactlyElementsOf(LIBRARY);
    }

    @Test
    @DisplayName("MEAL-11: vegetarian leaves out meat and fish, keeps eggs and dairy")
    void meal11() {
        assertThat(passing(choice(DietType.VEGETARIAN, Set.of(), Set.of(), Set.of(), Set.of()))).containsExactly(M1, M4);
    }

    @Test
    @DisplayName("MEAL-n: lactose leaves out dairy meals")
    void mealN() {
        assertThat(passing(choice(DietType.OMNIVORE, Set.of(Allergen.LACTOSE), Set.of(), Set.of(), Set.of())))
                .containsExactly(M2, M3, M5);
    }

    @Test
    @DisplayName("MEAL-o: gluten leaves out oats and flatbread")
    void mealO() {
        assertThat(passing(choice(DietType.OMNIVORE, Set.of(Allergen.GLUTEN), Set.of(), Set.of(), Set.of())))
                .containsExactly(M2, M3, M4);
    }

    @Test
    @DisplayName("MEAL-p: a fish allergy wins over a canned tuna exception")
    void mealP() {
        assertThat(passing(choice(DietType.OMNIVORE, Set.of(Allergen.FISH), Set.of(FoodGroup.FISH), Set.of(),
                Set.of("tuna-water")))).doesNotContain(M3);
    }

    @Test
    @DisplayName("PRF-04h: an exception never overrides the vegetarian diet")
    void prf04h() {
        assertThat(passing(choice(DietType.VEGETARIAN, Set.of(), Set.of(FoodGroup.FISH), Set.of(), Set.of("tuna-water"))))
                .doesNotContain(M3);
    }

    @Test
    @DisplayName("MEAL-09b: my meals are filtered by allergies and diet but not by dislikes")
    void meal09b() {
        MealFilter filter = new MealFilter(dislikes(Set.of(FoodGroup.FISH), Set.of(), Set.of()));
        MealFilter lactose = new MealFilter(choice(DietType.OMNIVORE, Set.of(Allergen.LACTOSE), Set.of(), Set.of(), Set.of()));

        assertThat(filter.passes(SampleMeals.mine(M3))).isTrue();
        assertThat(lactose.passes(SampleMeals.mine(M4))).isFalse();
    }

    @Test
    @DisplayName("SUG-6: the filter tells when dislikes removed a meal")
    void sug6RemovedByDislikes() {
        MealFilter filter = new MealFilter(dislikes(Set.of(FoodGroup.FISH), Set.of(), Set.of()));

        assertThat(filter.removedByDislikes(M3)).isTrue();
        assertThat(filter.removedByDislikes(M2)).isFalse();
    }

    @Test
    @DisplayName("MEAL-q: a lactose user logging M4 by hand gets an allergen warning")
    void mealQ() {
        MealFilter filter = new MealFilter(choice(DietType.OMNIVORE, Set.of(Allergen.LACTOSE), Set.of(), Set.of(), Set.of()));

        assertThat(filter.allergenWarning(M4.allergens())).isTrue();
        assertThat(filter.allergenWarning(M2.allergens())).isFalse();
    }

    @Test
    @DisplayName("PRF-04j: the filter line lists the diet, allergies, dislikes and exceptions")
    void prf04j() {
        FoodChoice petar = choice(DietType.OMNIVORE, Set.of(Allergen.LACTOSE), Set.of(FoodGroup.FISH), Set.of("hake"),
                Set.of("tuna-water"));

        assertThat(new MealFilter(petar).isFiltering()).isTrue();
        assertThat(new MealFilter(dislikes(Set.of(), Set.of(), Set.of())).isFiltering()).isFalse();
    }
}
