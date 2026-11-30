package com.pftapp.application.gym;

import com.pftapp.domain.gym.WorkoutProblem;

import java.util.List;

/** WRK-5: the workout breaks a rule and is not saved. */
public class WorkoutInvalidException extends RuntimeException {

    private final List<WorkoutProblem> problems;

    public WorkoutInvalidException(List<WorkoutProblem> problems) {
        super("Workout refused: " + problems);
        this.problems = List.copyOf(problems);
    }

    public List<WorkoutProblem> problems() {
        return problems;
    }
}
