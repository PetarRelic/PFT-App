package com.pftapp.domain.food;

/** AIL-12: when two food names are the same food for one user. */
public final class FoodName {

    private FoodName() {
    }

    /** Ignores case, Serbian accents, the alphabet and extra spaces. */
    public static boolean areSame(String one, String other) {
        return comparable(one).equals(comparable(other));
    }

    private static String comparable(String name) {
        return SerbianText.plain(name).replaceAll("\\s+", " ");
    }
}
