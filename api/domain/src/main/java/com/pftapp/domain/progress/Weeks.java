package com.pftapp.domain.progress;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;

/** Weeks run Monday to Sunday (PROG-03, ADJ-2). */
public final class Weeks {

    private Weeks() {
    }

    public static LocalDate mondayOf(LocalDate day) {
        return day.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
    }

    /** The Monday of the last week that has ended before today. */
    public static LocalDate lastFinished(LocalDate today) {
        return mondayOf(today).minusWeeks(1);
    }

    public static boolean isMonday(LocalDate day) {
        return day.getDayOfWeek() == DayOfWeek.MONDAY;
    }
}
