package com.pftapp.adapters.rest.progress;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.pftapp.application.progress.WeekSummaryView;

import java.time.LocalDate;
import java.util.List;

import static com.pftapp.adapters.rest.progress.Optionals.orNull;

/** PROG-03. daysWithinTarget is missing in a week with no food-logged day (PROG-03e), a sleep average in one without it (SLP-02c). */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record WeekSummaryResponse(LocalDate weekStart, Double averageKg, int weighIns, Double weightChangeKg,
                                  boolean followPlan, int sessionsDone, int sessionsPlanned, int ownWorkouts,
                                  List<TopSetResponse> topSets, Integer stepsAverage, int stepDays, Double waistCm,
                                  Double waistChangeCm, int foodLoggedDays, Integer daysWithinTarget,
                                  Double sleepHoursAverage, Double sleepQualityAverage, int sleepNights) {

    static WeekSummaryResponse from(WeekSummaryView view) {
        return new WeekSummaryResponse(view.weekStart(), orNull(view.averageKg()), view.weighIns(), orNull(view.weightChangeKg()),
                view.followPlan(), view.sessionsDone(), view.sessionsPlanned(), view.ownWorkouts(),
                view.topSets().stream().map(TopSetResponse::from).toList(), orNull(view.stepsAverage()), view.stepDays(),
                orNull(view.waistCm()), orNull(view.waistChangeCm()), view.foodLoggedDays(),
                view.foodLoggedDays() > 0 ? view.daysOnTarget() : null,
                orNull(view.sleep().averageHours()), orNull(view.sleep().averageQuality()), view.sleep().nights());
    }
}
