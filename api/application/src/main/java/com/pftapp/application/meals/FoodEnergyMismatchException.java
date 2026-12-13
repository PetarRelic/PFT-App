package com.pftapp.application.meals;

/** UFD-2a: kcal does not match protein, fat and carbs, and the user has not confirmed it. Nothing is saved. */
public class FoodEnergyMismatchException extends RuntimeException {

    public FoodEnergyMismatchException() {
        super("These numbers don't add up");
    }
}
