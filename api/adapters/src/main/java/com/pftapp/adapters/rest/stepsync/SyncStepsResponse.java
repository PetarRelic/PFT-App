package com.pftapp.adapters.rest.stepsync;

import com.pftapp.domain.progress.DayLog;

import java.time.LocalDate;

/** SYNC-05: the day and the steps saved for it. */
public record SyncStepsResponse(LocalDate date, int steps) {

    static SyncStepsResponse from(DayLog day) {
        return new SyncStepsResponse(day.date(), day.steps().orElseThrow());
    }
}
