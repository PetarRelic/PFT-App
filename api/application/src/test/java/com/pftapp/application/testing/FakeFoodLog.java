package com.pftapp.application.testing;

import com.pftapp.application.account.UserId;
import com.pftapp.application.progress.FoodLog;

import java.time.LocalDate;

/** Food logging comes in milestone 6; tests set how many days of a week count as logged. */
public class FakeFoodLog implements FoodLog {

    private int daysPerWeek;

    public void logEveryDay() {
        daysPerWeek = 7;
    }

    @Override
    public int daysLogged(UserId userId, LocalDate from, LocalDate to) {
        return daysPerWeek;
    }
}
