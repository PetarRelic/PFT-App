package com.pftapp.application.meals;

import java.util.List;

/** An entry breaks a rule (DAY-1, DAY-3). Nothing is saved. */
public class MealInvalidException extends RuntimeException {

    private final transient List<MealProblem> problems;

    public MealInvalidException(MealProblem problem) {
        super("The entry breaks a rule: " + problem);
        this.problems = List.of(problem);
    }

    public List<MealProblem> problems() {
        return problems;
    }
}
