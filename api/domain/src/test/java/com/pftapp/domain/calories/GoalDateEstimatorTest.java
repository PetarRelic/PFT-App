package com.pftapp.domain.calories;

import com.pftapp.domain.profile.ActivityLevel;
import com.pftapp.domain.profile.Profile;
import com.pftapp.domain.profile.Sex;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static com.pftapp.domain.profile.ProfileBuilder.aProfile;
import static org.assertj.core.api.Assertions.assertThat;

class GoalDateEstimatorTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 1);

    private final CalorieCalculator calculator = new CalorieCalculator();
    private final GoalDateEstimator estimator = new GoalDateEstimator();

    @Test
    @DisplayName("CAL-6a: CAL-A losing 10 kg reaches the goal on 16 Mar 2027")
    void goalDateWhenPaceIsCapped() {
        Profile profile = aProfile().heightCm(180).weightKg(95).age(35).goalWeightKg(85).build();
        CalorieTarget target = calculator.calculate(profile, Pace.THREE_QUARTERS_PERCENT);

        assertThat(estimator.estimate(profile, target, TODAY)).contains(LocalDate.of(2027, 3, 16));
    }

    @Test
    @DisplayName("CAL-6b: CAL-C with the floor applied reaches 55 kg on 25 Sep 2027")
    void goalDateWhenFloorIsApplied() {
        Profile profile = aProfile().sex(Sex.FEMALE).age(60).heightCm(155).weightKg(60)
                .activityLevel(ActivityLevel.SEDENTARY).goalWeightKg(55).build();
        CalorieTarget target = calculator.calculate(profile, Pace.HALF_PERCENT);

        assertThat(estimator.estimate(profile, target, TODAY)).contains(LocalDate.of(2027, 9, 25));
    }

    @Test
    @DisplayName("CAL-6c: with no goal weight there is no goal date")
    void noGoalNoDate() {
        Profile profile = CalorieCalculatorTest.calB();
        CalorieTarget target = calculator.calculate(profile, Pace.HALF_PERCENT);

        assertThat(estimator.estimate(profile, target, TODAY)).isEmpty();
    }

    @Test
    @DisplayName("CAL-6d: when the floor is above TDEE there is no deficit and no goal date")
    void noDeficitNoDate() {
        Profile profile = aProfile().sex(Sex.FEMALE).age(70).heightCm(150).weightKg(45)
                .activityLevel(ActivityLevel.SEDENTARY).goalWeightKg(44).build();
        CalorieTarget target = calculator.calculate(profile, Pace.HALF_PERCENT);

        assertThat(estimator.estimate(profile, target, TODAY)).isEmpty();
    }
}
