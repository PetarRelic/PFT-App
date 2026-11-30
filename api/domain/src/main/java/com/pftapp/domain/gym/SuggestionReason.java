package com.pftapp.domain.gym;

/** Why the next session's weight and reps are what they are (GYM-04d). */
public enum SuggestionReason {
    /** GYM-03d: no history yet. */
    FIRST_TIME,
    /** PRG-1. */
    ADD_WEIGHT,
    /** PRG-1 not met only because the last set's RIR was below the target. */
    HOLD_LOW_RIR,
    /** PRG-3. */
    ADD_REPS,
    /** PRG-4. */
    REDUCE_LOAD,
    /** GYM-04c: a body-weight exercise at the top of its range. */
    TRY_HARDER_EXERCISE,
    /** PRG-6. */
    DELOAD
}
