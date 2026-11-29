package com.pftapp.domain.profile;

import java.util.ArrayList;
import java.util.List;
import java.util.function.ToDoubleFunction;

import static com.pftapp.domain.profile.ValidationError.outOfRange;

/** Rules VAL-1 to VAL-9: a plan is generated only from a profile without errors. */
public class ProfileValidator {

    private static final int ADULT_AGE = 18;
    private static final double MIN_HEALTHY_BMI = 18.5;

    private static final List<Range> RANGES = List.of(
            new Range(ProfileField.AGE, 18, 80, Profile::age),
            new Range(ProfileField.HEIGHT_CM, 100, 250, Profile::heightCm),
            new Range(ProfileField.WEIGHT_KG, 35, 300, Profile::weightKg),
            new Range(ProfileField.DAYS_PER_WEEK, 2, 6, Profile::daysPerWeek),
            new Range(ProfileField.SESSION_MINUTES, 30, 120, Profile::sessionMinutes));

    public ValidationResult validate(Profile profile) {
        List<ValidationError> errors = new ArrayList<>();
        checkAge(profile, errors);
        checkRanges(profile, errors);
        if (hasValidBody(profile)) {
            checkBodyMassIndex(profile, errors);
            checkGoal(profile, errors);
        }
        checkHealthConditions(profile, errors);
        return new ValidationResult(errors);
    }

    private static void checkAge(Profile profile, List<ValidationError> errors) {
        if (profile.age() < ADULT_AGE) {
            errors.add(ValidationError.of(ValidationErrorCode.UNDERAGE));
        }
    }

    private static void checkRanges(Profile profile, List<ValidationError> errors) {
        RANGES.stream()
                .filter(range -> !isUnderageAge(range, profile))
                .filter(range -> !range.contains(profile))
                .forEach(range -> errors.add(outOfRange(range.field())));
    }

    private static boolean isUnderageAge(Range range, Profile profile) {
        return range.field() == ProfileField.AGE && profile.age() < ADULT_AGE;
    }

    private static boolean hasValidBody(Profile profile) {
        return RANGES.stream()
                .filter(range -> range.field() == ProfileField.HEIGHT_CM || range.field() == ProfileField.WEIGHT_KG)
                .allMatch(range -> range.contains(profile));
    }

    private static void checkBodyMassIndex(Profile profile, List<ValidationError> errors) {
        if (profile.bmi() < MIN_HEALTHY_BMI) {
            errors.add(ValidationError.of(ValidationErrorCode.UNDERWEIGHT));
        }
    }

    private static void checkGoal(Profile profile, List<ValidationError> errors) {
        profile.goalWeightKg().ifPresent(goalKg -> {
            if (goalKg >= profile.weightKg()) {
                errors.add(outOfRange(ProfileField.GOAL_WEIGHT_KG));
            } else if (profile.bmiAt(goalKg) < MIN_HEALTHY_BMI) {
                errors.add(ValidationError.of(ValidationErrorCode.GOAL_TOO_LOW));
            }
        });
    }

    private static void checkHealthConditions(Profile profile, List<ValidationError> errors) {
        if (!profile.healthConditions().isEmpty()) {
            errors.add(ValidationError.of(ValidationErrorCode.NEEDS_PROFESSIONAL));
        }
    }

    private record Range(ProfileField field, double min, double max, ToDoubleFunction<Profile> value) {

        boolean contains(Profile profile) {
            double actual = value.applyAsDouble(profile);
            return actual >= min && actual <= max;
        }
    }
}
