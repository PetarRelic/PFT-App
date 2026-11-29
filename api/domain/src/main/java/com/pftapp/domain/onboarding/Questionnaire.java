package com.pftapp.domain.onboarding;

import com.pftapp.domain.profile.ProfileField;
import com.pftapp.domain.profile.ProfileValidator;
import com.pftapp.domain.profile.ValidationError;
import com.pftapp.domain.profile.ValidationErrorCode;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/** Questionnaire rules (PRF-00): which step comes next, and which rules each step must pass. */
public class Questionnaire {

    private static final double MIN_HEALTHY_BMI = 18.5;
    private static final double CM_PER_METRE = 100.0;

    private final ProfileValidator validator = new ProfileValidator();

    /** PRF-00c, PRF-00d: the first step that is missing or no longer valid; the summary when none is. */
    public OnboardingStep nextStep(Answers answers, LocalDate today) {
        return Arrays.stream(OnboardingStep.values())
                .filter(step -> step != OnboardingStep.SUMMARY)
                .filter(step -> !answers.isAnswered(step) || !errorsFor(answers, step, today).isEmpty())
                .findFirst()
                .orElse(OnboardingStep.SUMMARY);
    }

    /** ONB-1, ONB-2: every failed rule that belongs to one step. Earlier steps must be answered. */
    public List<ValidationError> errorsFor(Answers answers, OnboardingStep step, LocalDate today) {
        List<ValidationError> errors = new ArrayList<>(validator.validate(ProfileAssembler.assemble(answers, today)).errors());
        errors.addAll(foodErrors(answers));
        errors.addAll(disclaimerErrors(answers));
        return errors.stream().filter(error -> stepOf(error) == step).toList();
    }

    /** PRF-05c: every failed rule of every answered step. */
    public List<ValidationError> allErrors(Answers answers, LocalDate today) {
        return Arrays.stream(OnboardingStep.values())
                .filter(answers::isAnswered)
                .flatMap(step -> errorsFor(answers, step, today).stream())
                .toList();
    }

    /** PRF-02b: the lowest goal weight with a BMI of 18.5, rounded up to 0.1 kg. */
    public double lowestGoalWeightKg(BodyData body) {
        double heightM = body.heightCm() / CM_PER_METRE;
        return Math.ceil(MIN_HEALTHY_BMI * heightM * heightM * 10) / 10;
    }

    private static List<ValidationError> foodErrors(Answers answers) {
        return answers.food()
                .filter(food -> !ProfileField.MEALS_PER_DAY.range().orElseThrow().contains(food.mealsPerDay()))
                .map(food -> List.of(ValidationError.outOfRange(ProfileField.MEALS_PER_DAY)))
                .orElse(List.of());
    }

    private static List<ValidationError> disclaimerErrors(Answers answers) {
        return answers.health()
                .filter(health -> !health.acceptsCurrentDisclaimer())
                .map(health -> List.of(ValidationError.of(ValidationErrorCode.DISCLAIMER_NOT_ACCEPTED)))
                .orElse(List.of());
    }

    private static OnboardingStep stepOf(ValidationError error) {
        return switch (error.code()) {
            case UNDERAGE, UNDERWEIGHT -> OnboardingStep.BODY;
            case GOAL_TOO_LOW -> OnboardingStep.GOAL;
            case NEEDS_PROFESSIONAL, DISCLAIMER_NOT_ACCEPTED -> OnboardingStep.HEALTH;
            case OUT_OF_RANGE -> stepOf(error.field().orElseThrow());
        };
    }

    private static OnboardingStep stepOf(ProfileField field) {
        return switch (field) {
            case AGE, HEIGHT_CM, WEIGHT_KG -> OnboardingStep.BODY;
            case GOAL_WEIGHT_KG -> OnboardingStep.GOAL;
            case DAYS_PER_WEEK, SESSION_MINUTES -> OnboardingStep.TRAINING;
            case MEALS_PER_DAY -> OnboardingStep.FOOD;
        };
    }
}
