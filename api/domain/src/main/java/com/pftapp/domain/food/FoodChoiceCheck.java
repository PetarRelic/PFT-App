package com.pftapp.domain.food;

import com.pftapp.domain.onboarding.FoodChoice;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/** PRF-04e, PRF-04f: disliked foods are catalogue foods; exceptions are foods of a disliked group. */
public final class FoodChoiceCheck {

    private FoodChoiceCheck() {
    }

    public static List<String> problems(FoodChoice choice, FoodCatalogue catalogue) {
        List<String> problems = new ArrayList<>();
        if (!choice.dislikedFoods().stream().allMatch(id -> catalogue.find(id).isPresent())) {
            problems.add("dislikedFoods");
        }
        boolean exceptionsOk = choice.exceptions().stream()
                .map(catalogue::find)
                .allMatch(food -> isInDislikedGroup(food, choice));
        if (!exceptionsOk) {
            problems.add("exceptions");
        }
        return problems;
    }

    private static boolean isInDislikedGroup(Optional<Food> food, FoodChoice choice) {
        return food.filter(found -> choice.dislikedGroups().stream().anyMatch(found.category()::belongsTo)).isPresent();
    }
}
