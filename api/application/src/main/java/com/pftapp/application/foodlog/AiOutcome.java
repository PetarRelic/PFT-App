package com.pftapp.application.foodlog;

/** How a request for a draft ended. */
public enum AiOutcome {
    DRAFTED,
    /** AIL-9. */
    NO_FOOD,
    /** AIL-13: foods were found, but no row passed its checks. */
    NOTHING_WORKED_OUT,
    /** AIL-8. */
    UNAVAILABLE
}
