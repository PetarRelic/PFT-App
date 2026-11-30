package com.pftapp.domain.gym;

import com.pftapp.domain.profile.Experience;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;
import java.util.OptionalDouble;
import java.util.OptionalInt;

import static org.assertj.core.api.Assertions.assertThat;

class ProgressionTest {

    private static final LocalDate MONDAY = LocalDate.of(2026, 11, 30);

    private final ExerciseCatalogue catalogue = ExerciseCatalogue.standard();
    private final PrescriptionTable table = new PrescriptionTable();
    private final Progression progression = new Progression();

    private Exercise exercise(String id) {
        return catalogue.find(id).orElseThrow();
    }

    private Prescription compound(Experience experience) {
        return table.prescribe(experience, MovementKind.COMPOUND, false);
    }

    private static ExerciseSession session(int daysAgo, double loadKg, OptionalInt rir, int... reps) {
        List<SetResult> sets = java.util.Arrays.stream(reps).mapToObj(rep -> SetResult.of(loadKg, rep)).toList();
        return new ExerciseSession(MONDAY.minusDays(daysAgo), sets, rir);
    }

    private static ExerciseSession bodyweightSession(int... reps) {
        List<SetResult> sets = java.util.Arrays.stream(reps).mapToObj(SetResult::bodyweight).toList();
        return new ExerciseSession(MONDAY, sets, OptionalInt.empty());
    }

    private static Suggestion expected(double loadKg, SuggestionReason reason, Integer... reps) {
        return new Suggestion(OptionalDouble.of(loadKg), List.of(reps), reason);
    }

    @Test
    @DisplayName("PRG-a: bench, intermediate, 60 kg 10, 10, 10, RIR 1: 62.5 kg, target 6 reps")
    void prgA() {
        Suggestion next = progression.next(exercise("barbell-bench-press"), Experience.INTERMEDIATE,
                compound(Experience.INTERMEDIATE), List.of(session(3, 60, OptionalInt.of(1), 10, 10, 10)));

        assertThat(next).isEqualTo(expected(62.5, SuggestionReason.ADD_WEIGHT, 6, 6, 6));
    }

    @Test
    @DisplayName("PRG-b: squat, beginner, 60 kg 12, 12, RIR 2: 65 kg, target 8 reps")
    void prgB() {
        Suggestion next = progression.next(exercise("barbell-back-squat"), Experience.BEGINNER,
                compound(Experience.BEGINNER), List.of(session(3, 60, OptionalInt.of(2), 12, 12)));

        assertThat(next).isEqualTo(expected(65, SuggestionReason.ADD_WEIGHT, 8, 8));
    }

    @Test
    @DisplayName("PRG-c: squat, beginner, 60 kg 12, 12, RIR 0: stays at 60 kg, target 12, 12")
    void prgC() {
        Suggestion next = progression.next(exercise("barbell-back-squat"), Experience.BEGINNER,
                compound(Experience.BEGINNER), List.of(session(3, 60, OptionalInt.of(0), 12, 12)));

        assertThat(next).isEqualTo(expected(60, SuggestionReason.HOLD_LOW_RIR, 12, 12));
    }

    @Test
    @DisplayName("PRG-d: bench, intermediate, 60 kg 10, 9, 8: 60 kg, target 10, 10, 9")
    void prgD() {
        Suggestion next = progression.next(exercise("barbell-bench-press"), Experience.INTERMEDIATE,
                compound(Experience.INTERMEDIATE), List.of(session(3, 60, OptionalInt.empty(), 10, 9, 8)));

        assertThat(next).isEqualTo(expected(60, SuggestionReason.ADD_REPS, 10, 10, 9));
    }

    @Test
    @DisplayName("PRG-e: row, intermediate, 60 kg 7, 6, 5 for the first time: 60 kg, target 8, 7, 6")
    void prgE() {
        Suggestion next = progression.next(exercise("barbell-row"), Experience.INTERMEDIATE,
                compound(Experience.INTERMEDIATE), List.of(session(3, 60, OptionalInt.empty(), 7, 6, 5)));

        assertThat(next).isEqualTo(expected(60, SuggestionReason.ADD_REPS, 8, 7, 6));
    }

    @Test
    @DisplayName("PRG-f: row, intermediate, 60 kg 7, 6, 5 twice in a row: 52.5 kg, target 6 reps")
    void prgF() {
        Suggestion next = progression.next(exercise("barbell-row"), Experience.INTERMEDIATE,
                compound(Experience.INTERMEDIATE), List.of(
                        session(7, 60, OptionalInt.empty(), 7, 6, 5),
                        session(3, 60, OptionalInt.empty(), 7, 6, 5)));

        assertThat(next).isEqualTo(expected(52.5, SuggestionReason.REDUCE_LOAD, 6, 6, 6));
    }

    @Test
    @DisplayName("PRG-4: one bad session after a good one changes nothing but the reps")
    void prg4OneBadSession() {
        Suggestion next = progression.next(exercise("barbell-row"), Experience.INTERMEDIATE,
                compound(Experience.INTERMEDIATE), List.of(
                        session(7, 60, OptionalInt.empty(), 8, 8, 8),
                        session(3, 60, OptionalInt.empty(), 7, 6, 5)));

        assertThat(next).isEqualTo(expected(60, SuggestionReason.ADD_REPS, 8, 7, 6));
    }

    @Test
    @DisplayName("PRG-h: squat, beginner, 60 kg 12, 12 without RIR: 65 kg, target 8 reps (reps-only check)")
    void prgH() {
        Suggestion next = progression.next(exercise("barbell-back-squat"), Experience.BEGINNER,
                compound(Experience.BEGINNER), List.of(session(0, 60, OptionalInt.empty(), 12, 12)));

        assertThat(next).isEqualTo(expected(65, SuggestionReason.ADD_WEIGHT, 8, 8));
    }

    @Test
    @DisplayName("GYM-03d: the first time there is no suggested weight and the target is the top of the range")
    void firstTime() {
        Suggestion next = progression.next(exercise("barbell-back-squat"), Experience.BEGINNER,
                compound(Experience.BEGINNER), List.of());

        assertThat(next).isEqualTo(new Suggestion(OptionalDouble.empty(), List.of(12, 12), SuggestionReason.FIRST_TIME));
    }

    @Test
    @DisplayName("GYM-03f: a set with 0 reps counts as below the range")
    void zeroReps() {
        Suggestion next = progression.next(exercise("barbell-row"), Experience.INTERMEDIATE,
                compound(Experience.INTERMEDIATE), List.of(
                        session(7, 60, OptionalInt.empty(), 8, 8, 0),
                        session(3, 60, OptionalInt.empty(), 8, 0, 0)));

        assertThat(next.reason()).isEqualTo(SuggestionReason.REDUCE_LOAD);
    }

    @Test
    @DisplayName("GYM-04a: the heaviest set is the working weight, and a missing set takes the last target")
    void mixedLoadsAndMoreSets() {
        ExerciseSession mixed = new ExerciseSession(MONDAY,
                List.of(SetResult.of(57.5, 10), SetResult.of(60, 9)), OptionalInt.empty());

        Suggestion next = progression.next(exercise("barbell-bench-press"), Experience.INTERMEDIATE,
                compound(Experience.INTERMEDIATE), List.of(mixed));

        assertThat(next).isEqualTo(expected(60, SuggestionReason.ADD_REPS, 10, 10, 10));
    }

    @Test
    @DisplayName("GYM-04c: body-weight exercises add reps up to the top of the range")
    void bodyweightAddsReps() {
        Suggestion next = progression.next(exercise("push-up"), Experience.BEGINNER,
                compound(Experience.BEGINNER), List.of(bodyweightSession(10, 9)));

        assertThat(next).isEqualTo(new Suggestion(OptionalDouble.empty(), List.of(11, 10), SuggestionReason.ADD_REPS));
    }

    @Test
    @DisplayName("GYM-04c: at the top of the range a body-weight exercise stays there and suggests a harder one")
    void bodyweightAtTop() {
        Suggestion next = progression.next(exercise("push-up"), Experience.BEGINNER,
                compound(Experience.BEGINNER), List.of(bodyweightSession(12, 12)));

        assertThat(next).isEqualTo(new Suggestion(OptionalDouble.empty(), List.of(12, 12), SuggestionReason.TRY_HARDER_EXERCISE));
    }

    @Test
    @DisplayName("GYM-04c: a body-weight exercise below the range twice aims for the bottom of the range")
    void bodyweightBelowTwice() {
        Suggestion next = progression.next(exercise("push-up"), Experience.BEGINNER,
                compound(Experience.BEGINNER), List.of(bodyweightSession(5, 4), bodyweightSession(5, 4)));

        assertThat(next).isEqualTo(new Suggestion(OptionalDouble.empty(), List.of(8, 8), SuggestionReason.ADD_REPS));
    }

    @Test
    @DisplayName("PRG-g: intermediate deload week: bench was 3 sets at 62.5 kg, now 2 sets at 55 kg")
    void prgG() {
        Prescription deload = compound(Experience.INTERMEDIATE).deload();

        Suggestion next = progression.deload(exercise("barbell-bench-press"), deload,
                List.of(session(3, 62.5, OptionalInt.of(2), 8, 8, 8)));

        assertThat(next).isEqualTo(expected(55, SuggestionReason.DELOAD, 6, 6));
        assertThat(deload.rirMin()).isEqualTo(3);
        assertThat(deload.rirMax()).isEqualTo(5);
    }

    @Test
    @DisplayName("PRG-6: a deload with no history has no weight")
    void deloadFirstTime() {
        Suggestion next = progression.deload(exercise("barbell-bench-press"), compound(Experience.INTERMEDIATE).deload(), List.of());

        assertThat(next).isEqualTo(new Suggestion(OptionalDouble.empty(), List.of(6, 6), SuggestionReason.DELOAD));
    }

    @Test
    @DisplayName("GYM-04f: stalled after 3 sessions in a row that did not beat the one before")
    void stalled() {
        List<ExerciseSession> flat = List.of(
                session(21, 60, OptionalInt.empty(), 8, 8, 8),
                session(14, 60, OptionalInt.empty(), 8, 8, 8),
                session(7, 60, OptionalInt.empty(), 8, 8, 8),
                session(3, 60, OptionalInt.empty(), 8, 8, 7));

        assertThat(Progression.isStalled(flat)).isTrue();
        assertThat(Progression.isStalled(flat.subList(1, 4))).isFalse();
    }

    @Test
    @DisplayName("GYM-04f: more weight or more reps on the same weight is progress")
    void notStalled() {
        assertThat(Progression.isStalled(List.of(
                session(21, 60, OptionalInt.empty(), 8, 8, 8),
                session(14, 60, OptionalInt.empty(), 8, 8, 8),
                session(7, 60, OptionalInt.empty(), 9, 8, 8),
                session(3, 60, OptionalInt.empty(), 9, 8, 8)))).isFalse();
        assertThat(Progression.isStalled(List.of(
                session(21, 60, OptionalInt.empty(), 8, 8, 8),
                session(14, 60, OptionalInt.empty(), 8, 8, 8),
                session(7, 60, OptionalInt.empty(), 8, 8, 8),
                session(3, 62.5, OptionalInt.empty(), 6, 6, 6)))).isFalse();
    }
}
