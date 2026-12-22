package com.pftapp.domain.progress;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.OptionalDouble;
import java.util.OptionalInt;

/** Checks a day's log before it is saved (PROG-01, PROG-05a, LOG-1, LOG-2, SLP-01). Reports every problem at once. */
public class DayLogCheck {

    /** PROG-01b. */
    static final int DAYS_BACK = 30;

    public List<LogProblem> problems(DayLog log, LocalDate today) {
        List<LogProblem> problems = new ArrayList<>();
        if (!isDateAllowed(log.date(), today)) {
            problems.add(LogProblem.dateOutOfRange());
        }
        if (log.isEmpty()) {
            problems.add(LogProblem.nothingToSave());
        }
        checkRange(log.weightKg(), LogField.WEIGHT, problems);
        checkRange(log.waistCm(), LogField.WAIST, problems);
        checkRange(toDouble(log.steps()), LogField.STEPS, problems);
        checkRange(log.sleep().hours(), LogField.SLEEP_HOURS, problems);
        checkRange(toDouble(log.sleep().quality()), LogField.SLEEP_QUALITY, problems);
        return List.copyOf(problems);
    }

    /** PROG-01b, PROG-01c: from today back to 30 days before today. */
    public boolean isDateAllowed(LocalDate date, LocalDate today) {
        return !date.isAfter(today) && !date.isBefore(today.minusDays(DAYS_BACK));
    }

    private static OptionalDouble toDouble(OptionalInt value) {
        return value.isPresent() ? OptionalDouble.of(value.getAsInt()) : OptionalDouble.empty();
    }

    private static void checkRange(OptionalDouble value, LogField field, List<LogProblem> problems) {
        if (value.isPresent() && !field.allows(value.getAsDouble())) {
            problems.add(LogProblem.outOfRange(field));
        }
    }
}
