package com.pftapp.application.progress;

import com.pftapp.domain.progress.ChartDay;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.OptionalDouble;

/** The Progress tab and the Today cards (UI-1, UI-3). */
public record ProgressView(LocalDate today, ChartRange range, double goalWeightKg, List<ChartDay> days,
                           OptionalDouble latestWeightKg, OptionalDouble currentAverageKg, OptionalDouble sinceStartKg,
                           OptionalDouble rateKgPerWeek, OptionalDouble waistChangeCm, boolean waistDue, int stepTarget,
                           int targetKcal, Optional<LocalDate> firstWeek, Optional<LocalDate> lastFinishedWeek,
                           Optional<CheckInView> checkIn) {

    public ProgressView {
        days = List.copyOf(days);
    }
}
