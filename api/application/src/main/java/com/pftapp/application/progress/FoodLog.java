package com.pftapp.application.progress;

import com.pftapp.application.account.UserId;

import java.time.LocalDate;

/** Port: what the food log says about a range of days (ADJ-9, DAY-7, PROG-03e). */
public interface FoodLog {

    /** DAY-7: days from one date to another, both included, with food logged. */
    int daysLogged(UserId userId, LocalDate from, LocalDate to);

    /** PROG-03e: days with eaten kcal within 10% of that day's target. */
    int daysOnTarget(UserId userId, LocalDate from, LocalDate to);
}
