package com.pftapp.domain.gym;

import com.pftapp.domain.profile.Experience;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.assertj.core.api.Assertions.assertThat;

class PrescriptionTableTest {

    private final PrescriptionTable table = new PrescriptionTable();

    @ParameterizedTest(name = "EXP-1/2/3: {0} {1}, first slot {2}: {3} sets, {4}-{5} reps, RIR {6}-{7}, rest {8}-{9} s")
    @CsvSource({
            "BEGINNER, COMPOUND, true, 2, 8, 12, 2, 3, 120, 180",
            "BEGINNER, ISOLATION, false, 2, 12, 15, 2, 3, 60, 90",
            "INTERMEDIATE, COMPOUND, true, 3, 6, 10, 1, 3, 120, 180",
            "INTERMEDIATE, ISOLATION, false, 3, 10, 15, 1, 3, 60, 90",
            "ADVANCED, COMPOUND, true, 4, 5, 8, 0, 2, 120, 180",
            "ADVANCED, COMPOUND, false, 3, 5, 8, 0, 2, 120, 180",
            "ADVANCED, ISOLATION, false, 3, 10, 15, 0, 2, 60, 90",
    })
    void exp1to3(Experience experience, MovementKind kind, boolean firstSlot, int sets, int repsMin, int repsMax,
                 int rirMin, int rirMax, int restMin, int restMax) {
        assertThat(table.prescribe(experience, kind, firstSlot))
                .isEqualTo(new Prescription(sets, repsMin, repsMax, rirMin, rirMax, restMin, restMax));
    }

    @ParameterizedTest(name = "{0}: {1} minutes give {2} exercises")
    @CsvSource({
            "EXP-a, 30, 3",
            "EXP-b, 45, 3",
            "EXP-c, 60, 5",
            "EXP-d, 90, 8",
            "EXP-e, 120, 8",
    })
    void exp4(String id, int sessionMinutes, int exercises) {
        assertThat(PrescriptionTable.exercisesPerSession(sessionMinutes)).isEqualTo(exercises);
    }

    @Test
    @DisplayName("PRG-6: a deload halves the sets (rounded up) and adds 2 to the target RIR")
    void deload() {
        Prescription intermediateCompound = table.prescribe(Experience.INTERMEDIATE, MovementKind.COMPOUND, false);

        assertThat(intermediateCompound.deload()).isEqualTo(new Prescription(2, 6, 10, 3, 5, 120, 180));
    }

    @Test
    @DisplayName("GYM-01h: sets can change for the volume check")
    void withSets() {
        Prescription beginner = table.prescribe(Experience.BEGINNER, MovementKind.COMPOUND, true);

        assertThat(beginner.withSets(4).sets()).isEqualTo(4);
    }
}
