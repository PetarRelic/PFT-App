package com.pftapp.domain.foodlog;

import com.pftapp.domain.food.MealType;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;

class MealTextTest {

    @ParameterizedTest(name = "{0}")
    @DisplayName("CCH-1: lower case, trimmed, single spaces, Cyrillic turned into Latin")
    @CsvSource({"'  2 Jaja  i\tHLEB ', 2 jaja i hleb", "2 јаја и парче хлеба, 2 jaja i parče hleba",
            "Њоке и љути џем од ђумбира, njoke i ljuti džem od đumbira"})
    void normalised(String text, String expected) {
        assertThat(new MealText(text).normalised()).isEqualTo(expected);
    }

    @Test
    @DisplayName("AIL-1: a text has 1 to 300 characters")
    void length() {
        assertThat(MealText.isValid("a")).isTrue();
        assertThat(MealText.isValid("a".repeat(300))).isTrue();
        assertThat(MealText.isValid("a".repeat(301))).isFalse();
        assertThat(MealText.isValid("  ")).isFalse();
        assertThat(MealText.isValid(null)).isFalse();
    }

    @ParameterizedTest(name = "{0} is {1}")
    @DisplayName("AIL-a: the meal the text names")
    @CsvSource({"2 jaja i parce hleba za dorucak, BREAKFAST", "Јаја за доручак, BREAKFAST", "za ručak pasulj, LUNCH",
            "eggs for dinner, DINNER", "večera: sir, DINNER", "užina jabuka, SNACK", "apple as a snack, SNACK",
            "toast at breakfast, BREAKFAST", "posle večere jogurt, DINNER"})
    void namesMeal(String text, MealType expected) {
        assertThat(new MealText(text).namedMeal()).contains(expected);
    }

    @ParameterizedTest(name = "{0}")
    @DisplayName("AIL-1: no meal word, or two different ones, leaves the chosen meal")
    @ValueSource(strings = {"pola kile piletine", "pileca prsa", "jaja za dorucak i sir za veceru"})
    void namesNoSingleMeal(String text) {
        assertThat(new MealText(text).namedMeal()).isEmpty();
    }
}
