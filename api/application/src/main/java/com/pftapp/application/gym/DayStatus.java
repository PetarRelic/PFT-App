package com.pftapp.application.gym;

/** What a day of the plan looks like (GYM-01a, GYM-02). */
public enum DayStatus {
    REST,
    CARDIO,
    PLANNED,
    DONE,
    /** The session was not logged by the end of the next day; it can still be logged for 7 days (GYM-03i). */
    MISSED
}
