package com.pftapp.adapters.rest.progress;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.pftapp.domain.progress.ChartDay;
import com.pftapp.domain.progress.DayLog;

import java.time.LocalDate;

import static com.pftapp.adapters.rest.progress.Optionals.orNull;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ChartDayResponse(LocalDate date, Double weightKg, Double waistCm, Integer steps, Double sleepHours,
                               Integer sleepQuality, Double averageKg) {

    static ChartDayResponse from(ChartDay day) {
        DayLog log = day.log();
        return new ChartDayResponse(log.date(), orNull(log.weightKg()), orNull(log.waistCm()), orNull(log.steps()),
                orNull(log.sleep().hours()), orNull(log.sleep().quality()), orNull(day.averageKg()));
    }
}
