package com.pftapp.domain.food;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.assertj.core.api.Assertions.assertThat;

class FoodNameTest {

    @ParameterizedTest(name = "{0} = {1}")
    @DisplayName("AIL-12: names match ignoring case, Serbian accents and Cyrillic or Latin")
    @CsvSource({"jaja, Jaja", "Јаја, jaja", "Пасуљ, pasulj", "Čvarci, cvarci", "Ђевђир, đevđir", "'  beli   hleb ', Beli hleb"})
    void same(String one, String other) {
        assertThat(FoodName.areSame(one, other)).isTrue();
    }

    @Test
    @DisplayName("AIL-12: different names stay different")
    void different() {
        assertThat(FoodName.areSame("jaje", "jaja")).isFalse();
        assertThat(FoodName.areSame("beli hleb", "hleb")).isFalse();
    }
}
