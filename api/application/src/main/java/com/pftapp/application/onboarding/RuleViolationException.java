package com.pftapp.application.onboarding;

import com.pftapp.domain.profile.ValidationError;

import java.util.List;
import java.util.OptionalDouble;

/** ONB-1, ONB-2: the answers break one or more VAL rules; nothing was saved. */
public class RuleViolationException extends RuntimeException {

    private final List<ValidationError> errors;
    private final OptionalDouble lowestGoalWeightKg;

    public RuleViolationException(List<ValidationError> errors, OptionalDouble lowestGoalWeightKg) {
        super("Rules broken: " + errors);
        this.errors = List.copyOf(errors);
        this.lowestGoalWeightKg = lowestGoalWeightKg;
    }

    public List<ValidationError> errors() {
        return errors;
    }

    /** PRF-02b: set when the goal is too low. */
    public OptionalDouble lowestGoalWeightKg() {
        return lowestGoalWeightKg;
    }
}
