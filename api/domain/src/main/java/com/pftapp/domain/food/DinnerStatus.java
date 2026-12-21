package com.pftapp.domain.food;

/** What the dinner helper has to show (DIN-4, DIN-7, DIN-7a, DIN-8). */
public enum DinnerStatus {
    /** Up to 3 dinners (DIN-4). */
    SUGGESTIONS,
    /** Top-up foods alone (DIN-7, DIN-7a). */
    LIGHT,
    /** The day's calories are reached (DIN-8). */
    AT_TARGET,
    /** Neither a dinner nor a top-up fits (DIN-7a). */
    NOTHING_FITS
}
