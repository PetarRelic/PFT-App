package com.pftapp.application.foodlog;

import com.pftapp.application.account.UserId;

import java.time.LocalDate;

/** Port: how many AI requests each user made on each day (AIL-8). */
public interface AiDailyUsage {

    /** Counts one more request, or returns false when the limit is reached. Safe for requests at the same time. */
    boolean takeOne(UserId userId, LocalDate date, int limit);
}
