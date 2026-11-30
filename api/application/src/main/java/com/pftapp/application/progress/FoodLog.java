package com.pftapp.application.progress;

import com.pftapp.application.account.UserId;

import java.time.LocalDate;

/** Port: on how many days food was logged (ADJ-9). Food logging comes in milestone 6. */
public interface FoodLog {

    /** Days from one date to another, both included, with food logged. */
    int daysLogged(UserId userId, LocalDate from, LocalDate to);
}
