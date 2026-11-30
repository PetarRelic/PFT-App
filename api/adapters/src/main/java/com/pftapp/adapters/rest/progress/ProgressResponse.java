package com.pftapp.adapters.rest.progress;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.pftapp.application.progress.ChartRange;
import com.pftapp.application.progress.ProgressView;

import java.time.LocalDate;
import java.util.List;

import static com.pftapp.adapters.rest.progress.Optionals.orNull;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ProgressResponse(LocalDate today, ChartRange range, double goalWeightKg, List<ChartDayResponse> days,
                               Double latestWeightKg, Double currentAverageKg, Double sinceStartKg, Double rateKgPerWeek,
                               Double waistChangeCm, boolean waistDue, int stepTarget, int targetKcal, LocalDate firstWeek,
                               LocalDate lastFinishedWeek, CheckInResponse checkIn) {

    static ProgressResponse from(ProgressView view) {
        return new ProgressResponse(
                view.today(),
                view.range(),
                view.goalWeightKg(),
                view.days().stream().map(ChartDayResponse::from).toList(),
                orNull(view.latestWeightKg()),
                orNull(view.currentAverageKg()),
                orNull(view.sinceStartKg()),
                orNull(view.rateKgPerWeek()),
                orNull(view.waistChangeCm()),
                view.waistDue(),
                view.stepTarget(),
                view.targetKcal(),
                view.firstWeek().orElse(null),
                view.lastFinishedWeek().orElse(null),
                view.checkIn().map(CheckInResponse::from).orElse(null));
    }
}
