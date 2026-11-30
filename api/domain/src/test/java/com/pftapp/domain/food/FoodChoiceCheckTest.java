package com.pftapp.domain.food;

import com.pftapp.domain.macros.CarbStyle;
import com.pftapp.domain.onboarding.DietType;
import com.pftapp.domain.onboarding.FoodChoice;
import com.pftapp.domain.onboarding.FoodGroup;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

class FoodChoiceCheckTest {

    private final FoodCatalogue catalogue = FoodCatalogue.standard();

    private static FoodChoice choice(Set<FoodGroup> groups, Set<String> foods, Set<String> exceptions) {
        return new FoodChoice(DietType.OMNIVORE, Set.of(), groups, 4, CarbStyle.BALANCED, foods, exceptions);
    }

    @Test
    @DisplayName("PRF-04e: disliked single foods must be catalogue foods")
    void prf04e() {
        assertThat(FoodChoiceCheck.problems(choice(Set.of(), Set.of("hake"), Set.of()), catalogue)).isEmpty();
        assertThat(FoodChoiceCheck.problems(choice(Set.of(), Set.of("unicorn"), Set.of()), catalogue))
                .containsExactly("dislikedFoods");
    }

    @Test
    @DisplayName("PRF-04f: exceptions must be foods of a disliked group")
    void prf04f() {
        assertThat(FoodChoiceCheck.problems(choice(Set.of(FoodGroup.FISH), Set.of(), Set.of("tuna-water")), catalogue))
                .isEmpty();
        assertThat(FoodChoiceCheck.problems(choice(Set.of(), Set.of(), Set.of("tuna-water")), catalogue))
                .containsExactly("exceptions");
        assertThat(FoodChoiceCheck.problems(choice(Set.of(FoodGroup.FISH), Set.of(), Set.of("egg")), catalogue))
                .containsExactly("exceptions");
    }

    @Test
    @DisplayName("PRF-04i: answers from before milestone 6 have no single dislikes and no exceptions")
    void prf04i() {
        FoodChoice old = new FoodChoice(DietType.OMNIVORE, Set.of(), Set.of(FoodGroup.FISH), 4, CarbStyle.BALANCED);

        assertThat(old.dislikedFoods()).isEmpty();
        assertThat(old.exceptions()).isEmpty();
    }
}
