package com.pftapp.application.progress;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;

/** A user's stored plan changes, and what they add up to. */
final class PlanChanges {

    private final List<PlanChange> changes;

    PlanChanges(List<PlanChange> changes) {
        this.changes = List.copyOf(changes);
    }

    /** PROG-04b. */
    int kcalChange() {
        return accepted().mapToInt(PlanChange::kcalChange).sum();
    }

    /** ADJ-4. */
    int stepBonus() {
        return accepted().mapToInt(PlanChange::stepChange).sum();
    }

    /** The changes without the answer to this week's check-in. */
    PlanChanges withoutAnswerFor(LocalDate weekStart) {
        return new PlanChanges(changes.stream()
                .filter(change -> change.kind() != PlanChangeKind.SUGGESTION || !change.weekStart().equals(weekStart))
                .toList());
    }

    Optional<PlanChange> answerFor(LocalDate weekStart) {
        return changes.stream()
                .filter(change -> change.kind() == PlanChangeKind.SUGGESTION && change.weekStart().equals(weekStart))
                .findFirst();
    }

    Optional<PlanChange> newWeightFor(LocalDate weekStart) {
        return changes.stream()
                .filter(change -> change.kind() == PlanChangeKind.NEW_WEIGHT && change.weekStart().equals(weekStart))
                .findFirst();
    }

    /** CHK-5: a change accepted for an earlier check-in, less than two full weeks before this one. */
    boolean waitingAt(LocalDate weekStart, ZoneId zone) {
        LocalDate weekBefore = weekStart.minusWeeks(1);
        return accepted()
                .filter(change -> change.weekStart().isBefore(weekStart))
                .anyMatch(change -> weekBefore.isBefore(change.answeredAt().atZone(zone).toLocalDate()));
    }

    private Stream<PlanChange> accepted() {
        return changes.stream().filter(PlanChange::isAcceptedSuggestion);
    }
}
