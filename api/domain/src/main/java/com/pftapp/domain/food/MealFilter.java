package com.pftapp.domain.food;

import com.pftapp.domain.onboarding.Allergen;
import com.pftapp.domain.onboarding.DietType;
import com.pftapp.domain.onboarding.FoodChoice;

import java.util.Set;

/** What the user may be suggested: diet type (MEAL-11), allergies (MEAL-12) and dislikes with exceptions (MEAL-8). */
public final class MealFilter {

    private final FoodChoice choice;

    public MealFilter(FoodChoice choice) {
        this.choice = choice;
    }

    /** PRF-04g, PRF-04h, MEAL-09b: allergies and diet always count; dislikes only for recipes. */
    public boolean passes(MealOption meal) {
        return fitsDietAndAllergies(meal) && (meal.isMine() || !hasDislikedFood(meal));
    }

    /** DIN-6b: a top-up food fits the diet and allergies and is not disliked (MEAL-8, MEAL-11, MEAL-12). */
    public boolean passesFood(Food food) {
        boolean dietOk = choice.dietType() != DietType.VEGETARIAN || !food.category().isMeatOrFish();
        return dietOk && !allergenWarning(food.allergens()) && !isDisliked(food);
    }

    /** SUG-6: the meal fits the diet and allergies, and only a dislike left it out. */
    public boolean removedByDislikes(MealOption meal) {
        return fitsDietAndAllergies(meal) && !passes(meal);
    }

    /** DAY-5, MEAL-q: a hand-logged meal or food with one of the user's allergens. */
    public boolean allergenWarning(Set<Allergen> allergens) {
        return allergens.stream().anyMatch(choice.allergies()::contains);
    }

    /** PRF-04j: whether the Meals screen has anything to say about filters. */
    public boolean isFiltering() {
        return choice.dietType() != DietType.OMNIVORE || !choice.allergies().isEmpty()
                || !choice.dislikedGroups().isEmpty() || !choice.dislikedFoods().isEmpty();
    }

    private boolean fitsDietAndAllergies(MealOption meal) {
        boolean dietOk = choice.dietType() != DietType.VEGETARIAN || meal.isVegetarian();
        return dietOk && !allergenWarning(meal.allergens());
    }

    private boolean hasDislikedFood(MealOption meal) {
        return meal.foods().stream().anyMatch(this::isDisliked);
    }

    /** MEAL-8: a named food beats its group. */
    private boolean isDisliked(Food food) {
        if (choice.dislikedFoods().contains(food.id())) {
            return true;
        }
        if (choice.exceptions().contains(food.id())) {
            return false;
        }
        return choice.dislikedGroups().stream().anyMatch(food.category()::belongsTo);
    }
}
