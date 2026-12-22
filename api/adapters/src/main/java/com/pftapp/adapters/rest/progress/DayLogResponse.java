package com.pftapp.adapters.rest.progress;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.pftapp.domain.progress.DayLog;

import java.time.LocalDate;

import static com.pftapp.adapters.rest.progress.Optionals.orNull;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record DayLogResponse(LocalDate date, Double weightKg, Double waistCm, Integer steps, Double sleepHours,
                             Integer sleepQuality) {

    public static DayLogResponse from(DayLog log) {
        return new DayLogResponse(log.date(), orNull(log.weightKg()), orNull(log.waistCm()), orNull(log.steps()),
                orNull(log.sleep().hours()), orNull(log.sleep().quality()));
    }
}
