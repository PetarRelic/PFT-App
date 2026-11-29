package com.pftapp.domain.profile;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static com.pftapp.domain.profile.ProfileBuilder.aProfile;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

class ProfileTest {

    @Test
    @DisplayName("VAL-3: BMI is weight divided by height in metres squared")
    void bmi() {
        Profile profile = aProfile().heightCm(170).weightKg(52).build();

        assertThat(profile.bmi()).isCloseTo(17.99, within(0.005));
    }

    @Test
    @DisplayName("VAL-5: BMI at a goal weight uses the same height")
    void bmiAtGoal() {
        Profile profile = aProfile().heightCm(180).build();

        assertThat(profile.bmiAt(58)).isCloseTo(17.90, within(0.005));
    }
}
