package com.pftapp.application.progress;

import com.pftapp.domain.progress.WeekSleep;

import java.time.LocalDate;
import java.util.List;
import java.util.OptionalDouble;
import java.util.OptionalInt;

/** The summary of one finished week (PROG-03), with the days food was logged and on target (PROG-03e, DAY-7) and the sleep (SLP-02c). */
public record WeekSummaryView(LocalDate weekStart, OptionalDouble averageKg, int weighIns, OptionalDouble weightChangeKg,
                              boolean followPlan, int sessionsDone, int sessionsPlanned, int ownWorkouts,
                              List<TopSetView> topSets, OptionalInt stepsAverage, int stepDays, OptionalDouble waistCm,
                              OptionalDouble waistChangeCm, int foodLoggedDays, int daysOnTarget, WeekSleep sleep) {

    public WeekSummaryView {
        topSets = List.copyOf(topSets);
    }
}
