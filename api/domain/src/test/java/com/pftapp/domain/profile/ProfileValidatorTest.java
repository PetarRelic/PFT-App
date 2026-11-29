package com.pftapp.domain.profile;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

import static com.pftapp.domain.profile.ProfileBuilder.aProfile;
import static com.pftapp.domain.profile.ValidationError.outOfRange;
import static org.assertj.core.api.Assertions.assertThat;

class ProfileValidatorTest {

    private final ProfileValidator validator = new ProfileValidator();

    @Test
    @DisplayName("VAL: a typical profile is valid")
    void typicalProfileIsValid() {
        ValidationResult result = validator.validate(aProfile().build());

        assertThat(result.isValid()).isTrue();
        assertThat(result.errors()).isEmpty();
    }

    @Test
    @DisplayName("VAL-1a: age 17 is refused as UNDERAGE")
    void underageIsRefused() {
        assertThat(errorsFor(aProfile().age(17))).containsExactly(ValidationError.of(ValidationErrorCode.UNDERAGE));
    }

    @Test
    @DisplayName("VAL-1b: age 18 is valid")
    void eighteenIsValid() {
        assertThat(errorsFor(aProfile().age(18))).isEmpty();
    }

    @Test
    @DisplayName("VAL-2a: age 81 is OUT_OF_RANGE for age")
    void ageAboveRange() {
        assertThat(errorsFor(aProfile().age(81))).containsExactly(outOfRange(ProfileField.AGE));
    }

    @Test
    @DisplayName("VAL-2b: height 99 cm is OUT_OF_RANGE for heightCm")
    void heightBelowRange() {
        assertThat(errorsFor(aProfile().heightCm(99))).containsExactly(outOfRange(ProfileField.HEIGHT_CM));
    }

    @Test
    @DisplayName("VAL-2c: 7 training days is OUT_OF_RANGE for daysPerWeek")
    void tooManyTrainingDays() {
        assertThat(errorsFor(aProfile().daysPerWeek(7))).containsExactly(outOfRange(ProfileField.DAYS_PER_WEEK));
    }

    @Test
    @DisplayName("VAL-2d: a 25 minute session is OUT_OF_RANGE for sessionMinutes")
    void sessionTooShort() {
        assertThat(errorsFor(aProfile().sessionMinutes(25))).containsExactly(outOfRange(ProfileField.SESSION_MINUTES));
    }

    @Test
    @DisplayName("VAL-2e: weight 301 kg is OUT_OF_RANGE for weightKg, with no BMI check")
    void weightAboveRange() {
        assertThat(errorsFor(aProfile().weightKg(301))).containsExactly(outOfRange(ProfileField.WEIGHT_KG));
    }

    @Test
    @DisplayName("VAL-7: every range boundary is valid")
    void boundariesAreValid() {
        assertThat(errorsFor(aProfile().age(80).heightCm(250).weightKg(300).daysPerWeek(6).sessionMinutes(120))).isEmpty();
        assertThat(errorsFor(aProfile().heightCm(100).weightKg(35).daysPerWeek(2).sessionMinutes(30))).isEmpty();
    }

    @Test
    @DisplayName("VAL-3a: 170 cm and 52 kg (BMI 17.99) is UNDERWEIGHT")
    void underweightIsRefused() {
        assertThat(errorsFor(aProfile().heightCm(170).weightKg(52)))
                .containsExactly(ValidationError.of(ValidationErrorCode.UNDERWEIGHT));
    }

    @Test
    @DisplayName("VAL-3b: 170 cm and 53.5 kg (BMI 18.51) is valid")
    void justAboveUnderweightIsValid() {
        assertThat(errorsFor(aProfile().heightCm(170).weightKg(53.5))).isEmpty();
    }

    @ParameterizedTest
    @EnumSource(HealthCondition.class)
    @DisplayName("VAL-4a: a flagged health condition needs a professional")
    void healthConditionNeedsProfessional(HealthCondition condition) {
        assertThat(errorsFor(aProfile().healthConditions(condition)))
                .containsExactly(ValidationError.of(ValidationErrorCode.NEEDS_PROFESSIONAL));
    }

    @Test
    @DisplayName("VAL-5a: 180 cm with goal 58 kg (BMI 17.90) is GOAL_TOO_LOW")
    void goalTooLow() {
        assertThat(errorsFor(aProfile().heightCm(180).weightKg(80).goalWeightKg(58)))
                .containsExactly(ValidationError.of(ValidationErrorCode.GOAL_TOO_LOW));
    }

    @Test
    @DisplayName("VAL-5: a goal with BMI 18.5 or more is valid")
    void healthyGoalIsValid() {
        assertThat(errorsFor(aProfile().heightCm(180).weightKg(95).goalWeightKg(85))).isEmpty();
    }

    @Test
    @DisplayName("VAL-6a: age 17 and height 99 cm report UNDERAGE and OUT_OF_RANGE heightCm together")
    void reportsAllErrorsAtOnce() {
        assertThat(errorsFor(aProfile().age(17).heightCm(99)))
                .containsExactly(ValidationError.of(ValidationErrorCode.UNDERAGE), outOfRange(ProfileField.HEIGHT_CM));
    }

    @Test
    @DisplayName("VAL-9a: a goal equal to the current weight is OUT_OF_RANGE for goalWeightKg")
    void goalMustBeBelowCurrentWeight() {
        assertThat(errorsFor(aProfile().weightKg(90).goalWeightKg(90))).containsExactly(outOfRange(ProfileField.GOAL_WEIGHT_KG));
    }

    private java.util.List<ValidationError> errorsFor(ProfileBuilder profile) {
        return validator.validate(profile.build()).errors();
    }
}
