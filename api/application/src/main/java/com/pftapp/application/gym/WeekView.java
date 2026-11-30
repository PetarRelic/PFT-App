package com.pftapp.application.gym;

import com.pftapp.domain.gym.MuscleGroup;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;

/** The Plan tab (UI-2): Monday to Sunday of one week. */
public record WeekView(LocalDate weekStart, int weekNumber, boolean deload, boolean followPlan,
                       List<DayOfWeek> trainingDays, Set<MuscleGroup> volumeFlags, List<DayView> days) {

    public WeekView {
        trainingDays = List.copyOf(trainingDays);
        volumeFlags = Set.copyOf(volumeFlags);
        days = List.copyOf(days);
    }

    DayView day(LocalDate date) {
        return days.stream().filter(day -> day.date().equals(date)).findFirst().orElseThrow();
    }
}
