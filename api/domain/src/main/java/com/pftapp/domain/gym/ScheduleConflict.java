package com.pftapp.domain.gym;

import java.time.DayOfWeek;
import java.util.List;

/** SPL-3, GYM-06b: why moved days are refused, with the clashing days in the order they follow each other. */
public record ScheduleConflict(Reason reason, List<DayOfWeek> days) {

    public enum Reason {
        SAME_MUSCLES_IN_A_ROW,
        TOO_MANY_DAYS_IN_A_ROW
    }

    public ScheduleConflict {
        days = List.copyOf(days);
    }
}
