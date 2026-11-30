package com.pftapp.adapters.rest.gym;

import com.pftapp.application.gym.WeekView;
import com.pftapp.domain.gym.MuscleGroup;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.List;

public record WeekPlanResponse(LocalDate weekStart, int weekNumber, boolean deload, boolean followPlan,
                               List<DayOfWeek> trainingDays, List<MuscleGroup> volumeFlags, List<PlanDayResponse> days) {

    static WeekPlanResponse from(WeekView week) {
        return new WeekPlanResponse(week.weekStart(), week.weekNumber(), week.deload(), week.followPlan(), week.trainingDays(),
                week.volumeFlags().stream().sorted().toList(), week.days().stream().map(PlanDayResponse::from).toList());
    }
}
