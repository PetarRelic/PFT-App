package com.pftapp.domain.gym;

import com.pftapp.domain.profile.Experience;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.OptionalDouble;
import java.util.OptionalInt;

/** Double progression (PRG-1 to PRG-5) and the deload week (PRG-6). History is oldest first, counted sessions only. */
public final class Progression {

    private static final double REDUCE_FACTOR = 0.9;
    private static final int STALL_SESSIONS = 3;

    public Suggestion next(Exercise exercise, Experience experience, Prescription prescription,
                           List<ExerciseSession> history) {
        if (history.isEmpty()) {
            return new Suggestion(OptionalDouble.empty(), repeat(prescription.repsMax(), prescription.sets()),
                    SuggestionReason.FIRST_TIME);
        }
        ExerciseSession last = history.getLast();
        OptionalDouble load = exercise.isBodyweight() ? OptionalDouble.empty() : last.workingLoadKg();

        if (last.everySetReached(prescription.repsMax())) {
            return atTopOfRange(exercise, experience, prescription, last, load);
        }
        if (isBelowRangeTwice(history, prescription)) {
            OptionalDouble reduced = exercise.isBodyweight() ? load
                    : OptionalDouble.of(exercise.roundDownKg(load.orElse(0) * REDUCE_FACTOR));
            SuggestionReason reason = exercise.isBodyweight() ? SuggestionReason.ADD_REPS : SuggestionReason.REDUCE_LOAD;
            return new Suggestion(reduced, repeat(prescription.repsMin(), prescription.sets()), reason);
        }
        return new Suggestion(load, oneMoreRep(last, prescription), SuggestionReason.ADD_REPS);
    }

    /** PRG-6, PRG-g: the last working weight x 0.9, rounded down, at the bottom of the range. */
    public Suggestion deload(Exercise exercise, Prescription deloadPrescription, List<ExerciseSession> history) {
        OptionalDouble load = history.isEmpty() || exercise.isBodyweight()
                ? OptionalDouble.empty()
                : OptionalDouble.of(exercise.roundDownKg(history.getLast().workingLoadKg().orElse(0) * REDUCE_FACTOR));
        return new Suggestion(load, repeat(deloadPrescription.repsMin(), deloadPrescription.sets()), SuggestionReason.DELOAD);
    }

    /** GYM-04f (PRG-5): each of the 3 latest sessions failed to beat the one before it. */
    public static boolean isStalled(List<ExerciseSession> history) {
        if (history.size() <= STALL_SESSIONS) {
            return false;
        }
        List<ExerciseSession> recent = history.subList(history.size() - STALL_SESSIONS - 1, history.size());
        for (int i = 1; i < recent.size(); i++) {
            if (recent.get(i).beats(recent.get(i - 1))) {
                return false;
            }
        }
        return true;
    }

    private static Suggestion atTopOfRange(Exercise exercise, Experience experience, Prescription prescription,
                                           ExerciseSession last, OptionalDouble load) {
        List<Integer> top = repeat(prescription.repsMax(), prescription.sets());
        if (exercise.isBodyweight()) {
            return new Suggestion(load, top, SuggestionReason.TRY_HARDER_EXERCISE);
        }
        if (!hasEnoughReserve(last.lastSetRir(), prescription)) {
            return new Suggestion(load, top, SuggestionReason.HOLD_LOW_RIR);
        }
        double heavier = load.orElse(0) + exercise.incrementKg(experience);
        return new Suggestion(OptionalDouble.of(heavier), repeat(prescription.repsMin(), prescription.sets()),
                SuggestionReason.ADD_WEIGHT);
    }

    /** PRG-7: without a reported RIR, PRG-1 checks reps only. */
    private static boolean hasEnoughReserve(OptionalInt lastSetRir, Prescription prescription) {
        return lastSetRir.isEmpty() || lastSetRir.getAsInt() >= prescription.rirMin();
    }

    /** PRG-4: a set fell below the range in each of the 2 latest sessions. */
    private static boolean isBelowRangeTwice(List<ExerciseSession> history, Prescription prescription) {
        return history.size() >= 2
                && history.get(history.size() - 2).anySetBelow(prescription.repsMin())
                && history.getLast().anySetBelow(prescription.repsMin());
    }

    /** PRG-3, PRG-e: one more rep on each set below the top, at least the bottom of the range. */
    private static List<Integer> oneMoreRep(ExerciseSession last, Prescription prescription) {
        List<Integer> targets = new ArrayList<>();
        for (SetResult set : last.sets()) {
            int target = set.reps() >= prescription.repsMax() ? prescription.repsMax() : set.reps() + 1;
            targets.add(Math.clamp(target, prescription.repsMin(), prescription.repsMax()));
        }
        return fitToSets(targets, prescription.sets());
    }

    private static List<Integer> fitToSets(List<Integer> targets, int sets) {
        List<Integer> fitted = new ArrayList<>(targets.subList(0, Math.min(sets, targets.size())));
        while (fitted.size() < sets) {
            fitted.add(fitted.isEmpty() ? 0 : fitted.getLast());
        }
        return fitted;
    }

    private static List<Integer> repeat(int reps, int sets) {
        return Collections.nCopies(sets, reps);
    }
}
