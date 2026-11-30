package com.pftapp.application.gym;

import java.time.DayOfWeek;
import java.util.List;

/** The moved training days (GYM-06), empty for the defaults, and whether the user follows the app's plan (GYM-07g). */
public record TrainingSchedule(List<DayOfWeek> movedDays, boolean followPlan) {

    public static final TrainingSchedule DEFAULT = new TrainingSchedule(List.of(), true);

    public TrainingSchedule {
        movedDays = movedDays.stream().sorted().toList();
    }

    TrainingSchedule withMovedDays(List<DayOfWeek> days) {
        return new TrainingSchedule(days, followPlan);
    }

    TrainingSchedule withFollowPlan(boolean follow) {
        return new TrainingSchedule(movedDays, follow);
    }
}
