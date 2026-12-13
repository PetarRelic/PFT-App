package com.pftapp.application.meals;

import com.pftapp.application.account.UserId;
import com.pftapp.domain.food.Food;
import com.pftapp.domain.food.Recipe;
import com.pftapp.domain.food.RecipeBook;

import java.util.List;

/** Food search (FOOD-6, UFD-3), foods by id (PRF-04e, UFD-3) and recipe details (MEAL-04a). */
public class FindFoods {

    private final UserFoods foods;
    private final RecipeBook recipes;

    public FindFoods(UserFoods foods, RecipeBook recipes) {
        this.foods = foods;
        this.recipes = recipes;
    }

    public List<Food> search(UserId userId, String query) {
        return foods.search(userId, query);
    }

    /** Known foods only, in the order asked; my: ids only for the user's own foods. */
    public List<Food> byIds(UserId userId, List<String> ids) {
        return ids.stream().flatMap(id -> foods.find(userId, id).stream()).toList();
    }

    public Recipe recipe(String recipeId) {
        return recipes.find(recipeId).orElseThrow(MealItemNotFoundException::new);
    }
}
