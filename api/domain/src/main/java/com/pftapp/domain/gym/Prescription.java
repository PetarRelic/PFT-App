package com.pftapp.domain.gym;

/** Sets, rep range, target RIR and rest for one exercise (EXP-1 to EXP-3). */
public record Prescription(int sets, int repsMin, int repsMax, int rirMin, int rirMax, int restMinSeconds,
                           int restMaxSeconds) {

    private static final int DELOAD_EXTRA_RIR = 2;

    /** PRG-6: half the sets, rounded up, and 2 more reps in reserve. */
    public Prescription deload() {
        return new Prescription((sets + 1) / 2, repsMin, repsMax, rirMin + DELOAD_EXTRA_RIR, rirMax + DELOAD_EXTRA_RIR,
                restMinSeconds, restMaxSeconds);
    }

    /** GYM-01h. */
    public Prescription withSets(int newSets) {
        return new Prescription(newSets, repsMin, repsMax, rirMin, rirMax, restMinSeconds, restMaxSeconds);
    }
}
