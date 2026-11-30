package com.pftapp.application.progress;

import com.pftapp.application.account.UserId;
import com.pftapp.domain.progress.DayLog;

import java.time.LocalDate;
import java.util.List;

/** Port: each user's daily logs, one per day (LOG-1, DAT-6). */
public interface DailyLogStore {

    /** Oldest first. */
    List<DayLog> all(UserId userId);

    /** Creates or replaces the day. */
    void save(UserId userId, DayLog log);

    void delete(UserId userId, LocalDate date);
}
