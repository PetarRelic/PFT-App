package com.pftapp.adapters.rest.gym;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.pftapp.application.gym.NextSession;
import com.pftapp.application.gym.SessionOfWeek;
import com.pftapp.application.gym.TodayView;

import java.time.LocalDate;

/** GYM-02 and DAT-1 of milestone 7: fields that don't apply today are left out. */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record TodayResponse(LocalDate date, PlanDayResponse day, NextSession next, boolean deload, boolean followPlan,
                            int stepTarget, Integer weekNumber, Integer sessionOfWeek, Integer sessionsInWeek,
                            int sessionMinutes) {

    static TodayResponse from(TodayView today) {
        SessionOfWeek place = today.sessionOfWeek().orElse(null);
        return new TodayResponse(today.date(), PlanDayResponse.from(today.day()), today.next().orElse(null), today.deload(),
                today.followPlan(), today.stepTarget(),
                today.weekNumber().isPresent() ? today.weekNumber().getAsInt() : null,
                place == null ? null : place.number(),
                place == null ? null : place.count(),
                today.sessionMinutes());
    }
}
