package com.pftapp.application.onboarding;

import com.pftapp.domain.onboarding.Answers;
import com.pftapp.domain.onboarding.OnboardingStep;

import java.util.Arrays;

/** PRF-00b: an earlier step must be answered first. */
public class StepMissingException extends RuntimeException {

    private final OnboardingStep missingStep;

    public StepMissingException(OnboardingStep missingStep) {
        super("Step missing: " + missingStep);
        this.missingStep = missingStep;
    }

    static void requireStepsBefore(Answers answers, OnboardingStep step) {
        Arrays.stream(OnboardingStep.values())
                .filter(earlier -> earlier.compareTo(step) < 0)
                .filter(earlier -> !answers.isAnswered(earlier))
                .findFirst()
                .ifPresent(missing -> {
                    throw new StepMissingException(missing);
                });
    }

    public OnboardingStep missingStep() {
        return missingStep;
    }
}
