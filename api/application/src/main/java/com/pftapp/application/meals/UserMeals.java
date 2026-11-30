package com.pftapp.application.meals;

import com.pftapp.domain.food.MealFilter;
import com.pftapp.domain.onboarding.FoodChoice;
import com.pftapp.domain.onboarding.PlanTargets;

/** What the meal use cases need about one user: food answers, targets with accepted changes, and the CAL-4 floor. */
record UserMeals(FoodChoice food, PlanTargets targets, int floorKcal) {

    MealFilter filter() {
        return new MealFilter(food);
    }
}
