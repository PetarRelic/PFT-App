package com.pftapp.domain.progress;

/** The outcome of a weekly check-in (CHK-2, CHK-3, CHK-6). */
public enum CheckInResult {
    /** A week has fewer than 4 weigh-ins (ADJ-1). */
    INSUFFICIENT_DATA,
    /** The current average is at or below the goal (CHK-6). */
    GOAL_REACHED,
    /** Over 1.0% a week twice: +100 kcal (ADJ-5). */
    TOO_FAST,
    /** Flat scale, waist down 1.0 cm or more: no change (ADJ-10). */
    RECOMPOSITION,
    /** Flat scale, food logged on fewer than 5 of 7 days: no change (ADJ-9). */
    LOG_FOOD_FIRST,
    /** Under 0.25% a week twice: -100 kcal (ADJ-3). */
    TOO_SLOW,
    /** A cut would go below the floor: steps +1,500 instead (ADJ-4). */
    FLOOR_REACHED,
    /** From 0.25% to under 0.5% a week twice: no change (ADJ-11). */
    SLOW_BUT_OK,
    /** Anything else: no change. */
    ON_TRACK
}
