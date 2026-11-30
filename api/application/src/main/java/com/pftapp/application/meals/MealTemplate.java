package com.pftapp.application.meals;

import java.util.List;

/** MEAL-10a: the usual training day or rest day. */
public record MealTemplate(DayKind kind, List<TemplateEntry> entries) {

    public MealTemplate {
        entries = List.copyOf(entries);
    }
}
