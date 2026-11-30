package com.pftapp.domain.gym;

import java.time.LocalDate;
import java.util.List;
import java.util.OptionalDouble;
import java.util.OptionalInt;

/** What one exercise looked like in one workout: the sets and the optional RIR of the last set (PRG-7). */
public record ExerciseSession(LocalDate date, List<SetResult> sets, OptionalInt lastSetRir) {

    public ExerciseSession {
        sets = List.copyOf(sets);
    }

    /** GYM-04a: the heaviest set is the working weight. */
    public OptionalDouble workingLoadKg() {
        return sets.stream().map(SetResult::loadKg).filter(OptionalDouble::isPresent)
                .mapToDouble(OptionalDouble::getAsDouble).max();
    }

    public int totalReps() {
        return sets.stream().mapToInt(SetResult::reps).sum();
    }

    boolean everySetReached(int reps) {
        return sets.stream().allMatch(set -> set.reps() >= reps);
    }

    /** GYM-03f: a set with 0 reps counts as below the range too. */
    boolean anySetBelow(int reps) {
        return sets.stream().anyMatch(set -> set.reps() < reps);
    }

    /** GYM-04f: a higher weight, or the same weight and more reps in total. */
    boolean beats(ExerciseSession earlier) {
        double load = workingLoadKg().orElse(0);
        double earlierLoad = earlier.workingLoadKg().orElse(0);
        return load > earlierLoad || (load == earlierLoad && totalReps() > earlier.totalReps());
    }
}
