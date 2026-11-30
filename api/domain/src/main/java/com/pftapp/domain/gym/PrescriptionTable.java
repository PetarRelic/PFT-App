package com.pftapp.domain.gym;

import com.pftapp.domain.profile.Experience;

/** EXP-1 to EXP-4. */
public final class PrescriptionTable {

    private static final int WARM_UP_MINUTES = 10;
    private static final int MINUTES_PER_EXERCISE = 10;
    private static final int MIN_EXERCISES = 3;
    private static final int MAX_EXERCISES = 8;

    private static final int COMPOUND_REST_MIN = 120;
    private static final int COMPOUND_REST_MAX = 180;
    private static final int ISOLATION_REST_MIN = 60;
    private static final int ISOLATION_REST_MAX = 90;

    /** EXP-4. */
    public static int exercisesPerSession(int sessionMinutes) {
        int fits = (sessionMinutes - WARM_UP_MINUTES) / MINUTES_PER_EXERCISE;
        return Math.clamp(fits, MIN_EXERCISES, MAX_EXERCISES);
    }

    /** EXP-1 to EXP-3: advanced lifters do 4 sets on the first exercise of a session. */
    public Prescription prescribe(Experience experience, MovementKind kind, boolean firstSlot) {
        boolean compound = kind == MovementKind.COMPOUND;
        int restMin = compound ? COMPOUND_REST_MIN : ISOLATION_REST_MIN;
        int restMax = compound ? COMPOUND_REST_MAX : ISOLATION_REST_MAX;
        return switch (experience) {
            case BEGINNER -> compound
                    ? new Prescription(2, 8, 12, 2, 3, restMin, restMax)
                    : new Prescription(2, 12, 15, 2, 3, restMin, restMax);
            case INTERMEDIATE -> compound
                    ? new Prescription(3, 6, 10, 1, 3, restMin, restMax)
                    : new Prescription(3, 10, 15, 1, 3, restMin, restMax);
            case ADVANCED -> {
                int sets = firstSlot ? 4 : 3;
                yield compound
                        ? new Prescription(sets, 5, 8, 0, 2, restMin, restMax)
                        : new Prescription(sets, 10, 15, 0, 2, restMin, restMax);
            }
        };
    }
}
