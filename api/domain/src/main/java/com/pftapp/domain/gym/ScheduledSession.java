package com.pftapp.domain.gym;

import java.time.DayOfWeek;

/** A session on a weekday (SPL-1, SPL-2). */
public record ScheduledSession(DayOfWeek day, SessionType type) {
}
