package com.pftapp.domain.gym;

import java.time.LocalDate;

/**
 * GYM-03g to GYM-03i: a session can be logged and corrected up to 7 days after its date. Logged after the end of
 * the next day it is late, and a planned session without a workout by then is missed.
 */
public final class LoggingWindow {

    public static final int DAYS_BACK = 7;

    private LoggingWindow() {
    }

    public static boolean isOpen(LocalDate sessionDate, LocalDate today) {
        return !sessionDate.isAfter(today) && !today.isAfter(sessionDate.plusDays(DAYS_BACK));
    }

    public static boolean isLate(LocalDate sessionDate, LocalDate finishedOn) {
        return finishedOn.isAfter(endOfNextDay(sessionDate));
    }

    public static boolean isMissed(LocalDate sessionDate, LocalDate today) {
        return today.isAfter(endOfNextDay(sessionDate));
    }

    private static LocalDate endOfNextDay(LocalDate sessionDate) {
        return sessionDate.plusDays(1);
    }
}
