package com.pftapp.domain.gym;

import java.util.OptionalInt;

/** Why a workout is refused (WRK-5), with the index of the exercise it is about, from 0. */
public record WorkoutProblem(Code code, OptionalInt exerciseIndex) {

    public enum Code {
        DATE_IN_FUTURE,
        DATE_TOO_OLD,
        FINISHED_IN_FUTURE,
        FINISHED_BEFORE_DATE,
        NO_EXERCISES,
        TOO_MANY_EXERCISES,
        UNKNOWN_EXERCISE,
        NO_SETS,
        TOO_MANY_SETS,
        LOAD_MISSING,
        LOAD_NOT_ALLOWED,
        LOAD_OUT_OF_RANGE,
        REPS_OUT_OF_RANGE,
        RIR_OUT_OF_RANGE
    }

    static WorkoutProblem of(Code code) {
        return new WorkoutProblem(code, OptionalInt.empty());
    }

    static WorkoutProblem at(Code code, int exerciseIndex) {
        return new WorkoutProblem(code, OptionalInt.of(exerciseIndex));
    }
}
