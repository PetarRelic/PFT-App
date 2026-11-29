package com.pftapp.application.account;

import java.util.OptionalInt;

/** A request field that is missing or malformed before any rule runs (ACC-01c, ACC-01e). */
public record InputProblem(String field, Kind kind, OptionalInt min, OptionalInt max) {

    public enum Kind {
        LENGTH,
        FORMAT,
        REQUIRED
    }

    public static InputProblem length(String field, int min, int max) {
        return new InputProblem(field, Kind.LENGTH, OptionalInt.of(min), OptionalInt.of(max));
    }

    public static InputProblem required(String field) {
        return new InputProblem(field, Kind.REQUIRED, OptionalInt.empty(), OptionalInt.empty());
    }

    public static InputProblem format(String field) {
        return new InputProblem(field, Kind.FORMAT, OptionalInt.empty(), OptionalInt.empty());
    }
}
