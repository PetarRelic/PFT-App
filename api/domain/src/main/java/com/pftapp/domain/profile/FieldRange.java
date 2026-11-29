package com.pftapp.domain.profile;

/** An allowed range with inclusive bounds (VAL-7). */
public record FieldRange(double min, double max) {

    public boolean contains(double value) {
        return value >= min && value <= max;
    }
}
