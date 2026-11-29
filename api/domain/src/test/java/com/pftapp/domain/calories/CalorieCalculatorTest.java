package com.pftapp.domain.calories;

import com.pftapp.domain.profile.ActivityLevel;
import com.pftapp.domain.profile.Profile;
import com.pftapp.domain.profile.Sex;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static com.pftapp.domain.profile.ProfileBuilder.aProfile;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

class CalorieCalculatorTest {

    private static final double TWO_DECIMALS = 0.005;

    private final CalorieCalculator calculator = new CalorieCalculator();

    static Profile calA() {
        return aProfile().sex(Sex.MALE).age(35).heightCm(180).weightKg(95).activityLevel(ActivityLevel.MODERATE).build();
    }

    static Profile calB() {
        return aProfile().sex(Sex.FEMALE).age(28).heightCm(165).weightKg(70).activityLevel(ActivityLevel.LIGHT).build();
    }

    static Profile calC() {
        return aProfile().sex(Sex.FEMALE).age(60).heightCm(155).weightKg(60).activityLevel(ActivityLevel.SEDENTARY).build();
    }

    static Profile calD() {
        return aProfile().sex(Sex.MALE).age(30).heightCm(190).weightKg(160).activityLevel(ActivityLevel.EXTRA).build();
    }

    @Test
    @DisplayName("CAL-A: male 95 kg at 0.75% is capped at 25% of TDEE: 2210 kcal, PACE_CAPPED, 0.67 kg a week")
    void calA_paceCapped() {
        CalorieTarget target = calculator.calculate(calA(), Pace.THREE_QUARTERS_PERCENT);

        assertThat(target.bmr()).isCloseTo(1905, within(TWO_DECIMALS));
        assertThat(target.tdee()).isCloseTo(2952.75, within(TWO_DECIMALS));
        assertThat(target.deficit()).isCloseTo(738.19, within(TWO_DECIMALS));
        assertThat(target.targetKcal()).isEqualTo(2210);
        assertThat(target.flags()).containsExactly(CalorieFlag.PACE_CAPPED);
        assertThat(target.expectedWeeklyLossKg()).isEqualTo(0.67);
    }

    @Test
    @DisplayName("CAL-B: female 70 kg at 0.5%: 1580 kcal, no flags, 0.35 kg a week")
    void calB_plainDeficit() {
        CalorieTarget target = calculator.calculate(calB(), Pace.HALF_PERCENT);

        assertThat(target.bmr()).isCloseTo(1430.25, within(TWO_DECIMALS));
        assertThat(target.tdee()).isCloseTo(1966.59, within(TWO_DECIMALS));
        assertThat(target.deficit()).isCloseTo(385.00, within(TWO_DECIMALS));
        assertThat(target.targetKcal()).isEqualTo(1580);
        assertThat(target.flags()).isEmpty();
        assertThat(target.expectedWeeklyLossKg()).isEqualTo(0.35);
    }

    @Test
    @DisplayName("CAL-C: female 60 kg sedentary is raised to the 1,200 kcal floor: FLOOR_APPLIED, 0.12 kg a week")
    void calC_floorApplied() {
        CalorieTarget target = calculator.calculate(calC(), Pace.HALF_PERCENT);

        assertThat(target.bmr()).isCloseTo(1107.75, within(TWO_DECIMALS));
        assertThat(target.tdee()).isCloseTo(1329.30, within(TWO_DECIMALS));
        assertThat(target.deficit()).isCloseTo(330.00, within(TWO_DECIMALS));
        assertThat(target.targetKcal()).isEqualTo(1200);
        assertThat(target.flags()).containsExactly(CalorieFlag.FLOOR_APPLIED);
        assertThat(target.expectedWeeklyLossKg()).isEqualTo(0.12);
    }

    @Test
    @DisplayName("CAL-D: male 160 kg with a physical job: 4140 kcal, no flags, 0.80 kg a week")
    void calD_heavyAndVeryActive() {
        CalorieTarget target = calculator.calculate(calD(), Pace.HALF_PERCENT);

        assertThat(target.bmr()).isCloseTo(2642.5, within(TWO_DECIMALS));
        assertThat(target.tdee()).isCloseTo(5020.75, within(TWO_DECIMALS));
        assertThat(target.deficit()).isCloseTo(880.00, within(TWO_DECIMALS));
        assertThat(target.targetKcal()).isEqualTo(4140);
        assertThat(target.flags()).isEmpty();
        assertThat(target.expectedWeeklyLossKg()).isEqualTo(0.80);
    }

    @Test
    @DisplayName("CAL-2: the 'very' activity level multiplies BMR by 1.725")
    void calVeryActiveMultiplier() {
        Profile profile = aProfile().sex(Sex.MALE).age(35).heightCm(180).weightKg(95).activityLevel(ActivityLevel.VERY).build();

        assertThat(calculator.calculate(profile, Pace.HALF_PERCENT).tdee()).isCloseTo(1905 * 1.725, within(TWO_DECIMALS));
    }

    @Test
    @DisplayName("CAL-3: a 1% pace for 160 kg asks for 1760 kcal a day and is capped at 1255.19")
    void calOnePercentPace() {
        CalorieTarget target = calculator.calculate(calD(), Pace.ONE_PERCENT);

        assertThat(target.deficit()).isCloseTo(1255.19, within(TWO_DECIMALS));
        assertThat(target.flags()).containsExactly(CalorieFlag.PACE_CAPPED);
    }
}
