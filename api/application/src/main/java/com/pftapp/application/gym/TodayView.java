package com.pftapp.application.gym;

import java.time.LocalDate;
import java.util.Optional;

/** The workout card on Today (GYM-02, UI-1). */
public record TodayView(LocalDate date, DayView day, Optional<NextSession> next, boolean deload, boolean followPlan,
                        int stepTarget) {
}
