package com.pftapp.application.meals;

/** The rules an entry can break (DAY-1, DAY-3). */
public enum MealRule {
    DATE_OUT_OF_RANGE,
    DATE_IN_FUTURE,
    PORTION_OUT_OF_RANGE,
    UNKNOWN_ITEM
}
