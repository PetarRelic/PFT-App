package com.pftapp.domain.gym;

import com.pftapp.domain.profile.Experience;

import java.time.DayOfWeek;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * SPL-3: the same muscles must not be trained on two days in a row, and a beginner must not lift more than
 * 2 days in a row. Sunday and the next Monday are days in a row (GYM-06b).
 */
public final class ScheduleCheck {

    private static final int BEGINNER_MAX_DAYS_IN_A_ROW = 2;
    private static final int DAYS_IN_WEEK = 7;

    public List<ScheduleConflict> conflicts(Experience experience, List<ScheduledSession> sessions) {
        Map<DayOfWeek, SessionType> byDay = new EnumMap<>(DayOfWeek.class);
        sessions.forEach(session -> byDay.put(session.day(), session.type()));

        List<ScheduleConflict> conflicts = new ArrayList<>(muscleClashes(byDay));
        if (experience == Experience.BEGINNER) {
            longestLiftingRun(byDay).ifPresent(conflicts::add);
        }
        return conflicts;
    }

    private static List<ScheduleConflict> muscleClashes(Map<DayOfWeek, SessionType> byDay) {
        List<ScheduleConflict> clashes = new ArrayList<>();
        byDay.forEach((day, type) -> {
            SessionType next = byDay.get(day.plus(1));
            if (next != null && type.clashesWith(next)) {
                clashes.add(new ScheduleConflict(ScheduleConflict.Reason.SAME_MUSCLES_IN_A_ROW, List.of(day, day.plus(1))));
            }
        });
        return clashes;
    }

    private static Optional<ScheduleConflict> longestLiftingRun(Map<DayOfWeek, SessionType> byDay) {
        if (byDay.values().stream().allMatch(SessionType::isLifting) && byDay.size() == DAYS_IN_WEEK) {
            return Optional.of(new ScheduleConflict(ScheduleConflict.Reason.TOO_MANY_DAYS_IN_A_ROW, List.of(DayOfWeek.values())));
        }
        for (DayOfWeek start : DayOfWeek.values()) {
            if (isLifting(byDay, start) && !isLifting(byDay, start.minus(1))) {
                List<DayOfWeek> run = runFrom(byDay, start);
                if (run.size() > BEGINNER_MAX_DAYS_IN_A_ROW) {
                    return Optional.of(new ScheduleConflict(ScheduleConflict.Reason.TOO_MANY_DAYS_IN_A_ROW, run));
                }
            }
        }
        return Optional.empty();
    }

    private static List<DayOfWeek> runFrom(Map<DayOfWeek, SessionType> byDay, DayOfWeek start) {
        List<DayOfWeek> run = new ArrayList<>();
        for (DayOfWeek day = start; isLifting(byDay, day) && run.size() < DAYS_IN_WEEK; day = day.plus(1)) {
            run.add(day);
        }
        return run;
    }

    private static boolean isLifting(Map<DayOfWeek, SessionType> byDay, DayOfWeek day) {
        SessionType type = byDay.get(day);
        return type != null && type.isLifting();
    }
}
