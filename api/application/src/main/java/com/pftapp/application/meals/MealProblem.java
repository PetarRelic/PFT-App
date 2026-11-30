package com.pftapp.application.meals;

/** One broken rule and the request field it is about. */
public record MealProblem(MealRule rule, String field) {
}
