package com.pftapp.application.progress;

import com.pftapp.application.account.UserId;
import com.pftapp.application.onboarding.WeightListener;
import com.pftapp.domain.progress.DayLog;

import java.time.LocalDate;

/** LOG-3, LOG-4: a weight from the questionnaire becomes that day's weight entry; the day's other values stay. */
public class RecordWeight implements WeightListener {

    private final DailyLogStore logs;

    public RecordWeight(DailyLogStore logs) {
        this.logs = logs;
    }

    @Override
    public void weightSaved(UserId userId, LocalDate date, double weightKg) {
        DayLog day = logs.all(userId).stream()
                .filter(log -> log.date().equals(date))
                .findFirst()
                .orElse(DayLog.emptyOn(date));
        logs.save(userId, day.withWeight(weightKg).rounded());
    }
}
