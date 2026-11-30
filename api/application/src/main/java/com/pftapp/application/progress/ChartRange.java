package com.pftapp.application.progress;

import java.time.LocalDate;

/** PROG-02c: the last 4 weeks, the last 3 months, or all entries. */
public enum ChartRange {
    FOUR_WEEKS,
    THREE_MONTHS,
    ALL;

    private static final int FOUR_WEEKS_DAYS = 28;

    LocalDate firstDay(LocalDate today) {
        return switch (this) {
            case FOUR_WEEKS -> today.minusDays(FOUR_WEEKS_DAYS - 1);
            case THREE_MONTHS -> today.minusMonths(3).plusDays(1);
            case ALL -> LocalDate.MIN;
        };
    }
}
