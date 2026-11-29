package com.pftapp.domain.profile;

public enum ValidationErrorCode {
    UNDERAGE,
    OUT_OF_RANGE,
    UNDERWEIGHT,
    NEEDS_PROFESSIONAL,
    GOAL_TOO_LOW,
    /** PRF-06b: the current disclaimer version was not accepted. */
    DISCLAIMER_NOT_ACCEPTED
}
