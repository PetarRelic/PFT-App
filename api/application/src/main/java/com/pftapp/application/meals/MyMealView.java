package com.pftapp.application.meals;

import com.pftapp.domain.food.Ingredient;
import com.pftapp.domain.food.MealType;
import com.pftapp.domain.food.MyMeal;
import com.pftapp.domain.food.Nutrients;

import java.util.List;
import java.util.Set;

/** A my meal with its foods and computed values (MEAL-09a, MEAL-l). */
public record MyMealView(MyMeal meal) {

    public String id() {
        return meal.id();
    }

    public String name() {
        return meal.name();
    }

    public Set<MealType> mealTypes() {
        return meal.mealTypes();
    }

    public List<Ingredient> ingredients() {
        return meal.ingredients();
    }

    public Nutrients perServing() {
        return meal.perServing();
    }
}
