package com.pftapp.domain.gym;

import java.time.DayOfWeek;
import java.util.Collections;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/** The sessions of one week by weekday, and the groups whose weekly volume stays out of range (GYM-01h). */
public record WeekPlan(Map<DayOfWeek, PlannedSession> sessions, Set<MuscleGroup> volumeFlags) {

    public WeekPlan {
        Map<DayOfWeek, PlannedSession> byDay = new EnumMap<>(DayOfWeek.class);
        byDay.putAll(sessions);
        sessions = Collections.unmodifiableMap(byDay);
        Set<MuscleGroup> flags = EnumSet.noneOf(MuscleGroup.class);
        flags.addAll(volumeFlags);
        volumeFlags = Collections.unmodifiableSet(flags);
    }

    public Optional<PlannedSession> sessionOn(DayOfWeek day) {
        return Optional.ofNullable(sessions.get(day));
    }
}
