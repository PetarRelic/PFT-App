package com.pftapp.domain.progress;

import java.util.Optional;

/** One broken rule of a day's log; OUT_OF_RANGE names the value whose range was missed. */
public record LogProblem(LogRule rule, Optional<LogField> field) {

    public static LogProblem outOfRange(LogField field) {
        return new LogProblem(LogRule.OUT_OF_RANGE, Optional.of(field));
    }

    public static LogProblem dateOutOfRange() {
        return new LogProblem(LogRule.DATE_OUT_OF_RANGE, Optional.empty());
    }

    public static LogProblem nothingToSave() {
        return new LogProblem(LogRule.NOTHING_TO_SAVE, Optional.empty());
    }
}
