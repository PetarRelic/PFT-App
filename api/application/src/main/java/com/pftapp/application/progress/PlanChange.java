package com.pftapp.application.progress;

import java.time.Instant;
import java.time.LocalDate;
import java.util.OptionalDouble;

/**
 * One stored change of the plan for the check-in of a week: an accepted or dismissed suggestion with its calorie and
 * step changes, or a CHK-7 weight update with the new weight.
 */
public record PlanChange(LocalDate weekStart, PlanChangeKind kind, int kcalChange, int stepChange, OptionalDouble weightKg,
                         boolean accepted, Instant answeredAt) {

    static PlanChange answer(LocalDate weekStart, int kcalChange, int stepChange, boolean accepted, Instant at) {
        return new PlanChange(weekStart, PlanChangeKind.SUGGESTION, kcalChange, stepChange, OptionalDouble.empty(), accepted, at);
    }

    static PlanChange newWeight(LocalDate weekStart, double weightKg, Instant at) {
        return new PlanChange(weekStart, PlanChangeKind.NEW_WEIGHT, 0, 0, OptionalDouble.of(weightKg), true, at);
    }

    boolean isAcceptedSuggestion() {
        return kind == PlanChangeKind.SUGGESTION && accepted;
    }
}
