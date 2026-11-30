package com.pftapp.domain.food;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

/** MEAL-9: a meal the user saved, one serving of catalogue foods with grams. */
public record MyMeal(String id, String name, Set<MealType> mealTypes, List<Ingredient> ingredients) {

    public static final int MAX_NAME_LENGTH = 60;
    public static final int MAX_INGREDIENTS = 20;

    public MyMeal {
        mealTypes = Set.copyOf(mealTypes);
        ingredients = List.copyOf(ingredients);
    }

    /** MEAL-09a: the fields that are wrong, by request field name. */
    public static List<String> problems(String name, Set<MealType> mealTypes, List<Ingredient> ingredients) {
        List<String> problems = new ArrayList<>();
        if (name == null || name.isBlank() || name.strip().length() > MAX_NAME_LENGTH) {
            problems.add("name");
        }
        if (mealTypes.isEmpty()) {
            problems.add("mealTypes");
        }
        boolean badIngredients = ingredients.isEmpty() || ingredients.size() > MAX_INGREDIENTS
                || ingredients.stream().anyMatch(ingredient -> !Portion.isValidGrams(ingredient.grams()));
        if (badIngredients) {
            problems.add("ingredients");
        }
        return problems;
    }

    /** MEAL-l. */
    public Nutrients perServing() {
        return ingredients.stream().map(Ingredient::nutrients).reduce(Nutrients.NONE, Nutrients::plus);
    }

    public MealOption toOption() {
        return new MealOption(id, MealOrigin.MY_MEAL, name, name, mealTypes, perServing(),
                ingredients.stream().map(Ingredient::food).toList());
    }
}
