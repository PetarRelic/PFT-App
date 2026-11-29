package com.pftapp.adapters.rest;

import com.pftapp.application.account.InputProblem;
import com.pftapp.application.account.InvalidInputException;

import java.util.ArrayList;
import java.util.List;

/** Collects missing request fields so they are all reported together (ONB-2). */
public final class RequiredFields {

    private final List<InputProblem> problems = new ArrayList<>();

    public RequiredFields check(Object value, String field) {
        if (value == null) {
            problems.add(InputProblem.required(field));
        }
        return this;
    }

    public void throwIfMissing() {
        if (!problems.isEmpty()) {
            throw new InvalidInputException(problems);
        }
    }
}
