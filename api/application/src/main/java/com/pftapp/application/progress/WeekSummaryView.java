package com.pftapp.application.progress;

import java.time.LocalDate;
import java.util.List;
import java.util.OptionalDouble;
import java.util.OptionalInt;

/** The summary of one finished week (PROG-03). Days within the calorie target come with food logging (PROG-03e). */
public record WeekSummaryView(LocalDate weekStart, OptionalDouble averageKg, int weighIns, OptionalDouble weightChangeKg,
                              boolean followPlan, int sessionsDone, int sessionsPlanned, int ownWorkouts,
                              List<TopSetView> topSets, OptionalInt stepsAverage, int stepDays, OptionalDouble waistCm,
                              OptionalDouble waistChangeCm) {

    public WeekSummaryView {
        topSets = List.copyOf(topSets);
    }
}
