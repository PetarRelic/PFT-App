package com.pftapp.application.meals;

/** DAY-1: a recipe or my meal (in servings) or a single catalogue food (in grams). */
public enum EntryKind {
    RECIPE,
    MY_MEAL,
    FOOD;

    public boolean inGrams() {
        return this == FOOD;
    }
}
