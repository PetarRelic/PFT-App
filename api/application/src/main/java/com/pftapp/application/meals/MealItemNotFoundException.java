package com.pftapp.application.meals;

/** DAY-6: no entry, my meal, template or recipe with this id belongs to the caller. */
public class MealItemNotFoundException extends RuntimeException {

    public MealItemNotFoundException() {
        super("Not found");
    }
}
