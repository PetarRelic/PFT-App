package com.pftapp.application.meals;

import java.util.List;

/** UFD-4a: one or more of the user's meals use this food, so it is not deleted. */
public class MyFoodInUseException extends RuntimeException {

    private final List<String> mealNames;

    public MyFoodInUseException(List<String> mealNames) {
        super("Used in " + mealNames);
        this.mealNames = List.copyOf(mealNames);
    }

    public List<String> mealNames() {
        return mealNames;
    }
}
