package com.pftapp.application.gym;

import com.pftapp.domain.gym.ScheduleConflict;

import java.util.List;

/** GYM-06b: SCHEDULE_CONFLICT. */
public class ScheduleConflictException extends RuntimeException {

    private final List<ScheduleConflict> conflicts;

    public ScheduleConflictException(List<ScheduleConflict> conflicts) {
        super("Schedule conflict: " + conflicts);
        this.conflicts = List.copyOf(conflicts);
    }

    public List<ScheduleConflict> conflicts() {
        return conflicts;
    }
}
