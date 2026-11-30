package com.pftapp.domain.food;

import java.time.LocalDate;

/** DAY-3: plan from 7 days back to 7 days ahead; mark eaten only up to today. */
public final class MealDays {

    public static final int DAYS_BACK = 7;
    public static final int DAYS_AHEAD = 7;

    private MealDays() {
    }

    public static boolean canPlan(LocalDate date, LocalDate today) {
        return !date.isBefore(today.minusDays(DAYS_BACK)) && !date.isAfter(today.plusDays(DAYS_AHEAD));
    }

    public static boolean canEat(LocalDate date, LocalDate today) {
        return canPlan(date, today) && !date.isAfter(today);
    }
}
