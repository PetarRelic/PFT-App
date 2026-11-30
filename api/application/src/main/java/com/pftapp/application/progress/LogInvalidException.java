package com.pftapp.application.progress;

import com.pftapp.domain.progress.LogProblem;

import java.util.List;

/** A day's log breaks a rule (PROG-01b, PROG-01d, LOG-1). Nothing is saved. */
public class LogInvalidException extends RuntimeException {

    private final transient List<LogProblem> problems;

    public LogInvalidException(List<LogProblem> problems) {
        super("The day's log breaks a rule: " + problems);
        this.problems = List.copyOf(problems);
    }

    public List<LogProblem> problems() {
        return problems;
    }
}
