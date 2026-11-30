package com.pftapp.application.gym;

import java.time.LocalDate;
import java.util.Optional;
import java.util.OptionalInt;

/**
 * The workout card on Today (GYM-02, UI-1), with the plan week (HOME-01a), the place of today's session in the week
 * and the session length (HOME-01d).
 */
public record TodayView(LocalDate date, DayView day, Optional<NextSession> next, boolean deload, boolean followPlan,
                        int stepTarget, OptionalInt weekNumber, Optional<SessionOfWeek> sessionOfWeek,
                        int sessionMinutes) {
}
