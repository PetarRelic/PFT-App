package com.pftapp.domain.food;

import java.util.List;

/**
 * DIN-3 to DIN-6a: a dinner at its portion, the carbs it goes over for low carb (DIN-5), and its top-up with the
 * alternatives, best first (empty when there is none).
 */
public record SuggestedDinner(MealOption option, double servings, Nutrients nutrients, int carbsOver,
                              List<TopUp> topUps) {

    public SuggestedDinner {
        topUps = List.copyOf(topUps);
    }

    /** The dinner with its first top-up. */
    public Nutrients total() {
        return topUps.isEmpty() ? nutrients : nutrients.plus(topUps.getFirst().nutrients());
    }
}
