package com.pftapp.domain.gym;

import com.pftapp.domain.onboarding.TrainingChoice;

import java.time.DayOfWeek;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

/** GYM-01: the plan of one week from the training answers, the training weekdays and the week number. */
public final class WeekPlanner {

    private final WeeklySplit split = new WeeklySplit();
    private final SessionBuilder builder;

    public WeekPlanner(ExerciseCatalogue catalogue) {
        this.builder = new SessionBuilder(catalogue, new PrescriptionTable());
    }

    public WeekPlan plan(TrainingChoice training, List<DayOfWeek> trainingDays, int weekNumber) {
        Map<DayOfWeek, PlannedSession> sessions = new EnumMap<>(DayOfWeek.class);
        for (ScheduledSession scheduled : split.schedule(training.experience(), trainingDays, weekNumber)) {
            sessions.put(scheduled.day(), builder.build(scheduled.type(), training));
        }
        return VolumeCheck.balance(sessions, training.experience());
    }

    public SessionBuilder sessionBuilder() {
        return builder;
    }
}
