package com.pftapp.domain.profile;

import java.util.Optional;

/** Profile fields that can be OUT_OF_RANGE (VAL-2), with their allowed range where it is fixed. */
public enum ProfileField {
    AGE(new FieldRange(18, 80)),
    HEIGHT_CM(new FieldRange(100, 250)),
    WEIGHT_KG(new FieldRange(35, 300)),
    DAYS_PER_WEEK(new FieldRange(2, 6)),
    SESSION_MINUTES(new FieldRange(30, 120)),
    /** VAL-9: must be below the current weight, so there is no fixed range. */
    GOAL_WEIGHT_KG(null),
    MEALS_PER_DAY(new FieldRange(3, 5));

    private final FieldRange range;

    ProfileField(FieldRange range) {
        this.range = range;
    }

    public Optional<FieldRange> range() {
        return Optional.ofNullable(range);
    }
}
