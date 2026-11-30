package com.pftapp.application.meals;

import com.pftapp.application.account.UserId;

import java.time.LocalDate;
import java.util.Optional;

/**
 * Port: days that have had entries, and whether a template started them (MEAL-10b, DAT-9). A template fills only a
 * day that never had entries, so removed template meals do not come back.
 */
public interface FoodDayStore {

    /** Empty when the day never had an entry; otherwise whether a template filled it. */
    Optional<Boolean> filledFromTemplate(UserId userId, LocalDate date);

    void markStarted(UserId userId, LocalDate date, boolean fromTemplate);
}
