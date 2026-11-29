package com.pftapp.domain.profile;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class ProfileFieldTest {

    @Test
    @DisplayName("PRF-01b: each ranged field tells its allowed range, so the screen can show it")
    void rangedFieldsExposeTheirRange() {
        assertThat(ProfileField.AGE.range()).contains(new FieldRange(18, 80));
        assertThat(ProfileField.HEIGHT_CM.range()).contains(new FieldRange(100, 250));
        assertThat(ProfileField.WEIGHT_KG.range()).contains(new FieldRange(35, 300));
        assertThat(ProfileField.DAYS_PER_WEEK.range()).contains(new FieldRange(2, 6));
        assertThat(ProfileField.SESSION_MINUTES.range()).contains(new FieldRange(30, 120));
        assertThat(ProfileField.MEALS_PER_DAY.range()).contains(new FieldRange(3, 5));
    }

    @Test
    @DisplayName("VAL-9: the goal weight has no fixed range; it must be below the current weight")
    void goalHasNoFixedRange() {
        assertThat(ProfileField.GOAL_WEIGHT_KG.range()).isEmpty();
    }

    @Test
    @DisplayName("VAL-7: range bounds are inclusive")
    void boundsAreInclusive() {
        FieldRange range = new FieldRange(3, 5);

        assertThat(range.contains(3)).isTrue();
        assertThat(range.contains(5)).isTrue();
        assertThat(range.contains(2.9)).isFalse();
        assertThat(range.contains(5.1)).isFalse();
    }
}
