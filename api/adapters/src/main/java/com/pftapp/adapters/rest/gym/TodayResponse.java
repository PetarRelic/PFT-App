package com.pftapp.adapters.rest.gym;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.pftapp.application.gym.NextSession;
import com.pftapp.application.gym.TodayView;

import java.time.LocalDate;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record TodayResponse(LocalDate date, PlanDayResponse day, NextSession next, boolean deload, boolean followPlan,
                            int stepTarget) {

    static TodayResponse from(TodayView today) {
        return new TodayResponse(today.date(), PlanDayResponse.from(today.day()), today.next().orElse(null), today.deload(),
                today.followPlan(), today.stepTarget());
    }
}
