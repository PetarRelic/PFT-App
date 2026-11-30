package com.pftapp.domain.gym;

import java.util.List;

/** Muscle groups of the catalogue (CAT-2). The major ones get the weekly volume check (GYM-01h). */
public enum MuscleGroup {
    CHEST,
    BACK,
    SHOULDERS,
    BICEPS,
    TRICEPS,
    QUADS,
    HAMSTRINGS_GLUTES,
    CALVES,
    CORE;

    /** GYM-01h: checked in this order. */
    public static final List<MuscleGroup> MAJOR = List.of(CHEST, BACK, SHOULDERS, QUADS, HAMSTRINGS_GLUTES);
}
