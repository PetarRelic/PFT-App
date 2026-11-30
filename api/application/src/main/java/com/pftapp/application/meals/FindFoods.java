package com.pftapp.application.meals;

import com.pftapp.domain.food.Food;
import com.pftapp.domain.food.FoodCatalogue;
import com.pftapp.domain.food.Recipe;
import com.pftapp.domain.food.RecipeBook;

import java.util.List;

/** Food search (FOOD-6), foods by id (PRF-04e) and recipe details (MEAL-04a). The same for every user. */
public class FindFoods {

    private final FoodCatalogue catalogue;
    private final RecipeBook recipes;

    public FindFoods(FoodCatalogue catalogue, RecipeBook recipes) {
        this.catalogue = catalogue;
        this.recipes = recipes;
    }

    public List<Food> search(String query) {
        return catalogue.search(query);
    }

    /** Known foods only, in the order asked. */
    public List<Food> byIds(List<String> ids) {
        return ids.stream().flatMap(id -> catalogue.find(id).stream()).toList();
    }

    public Recipe recipe(String recipeId) {
        return recipes.find(recipeId).orElseThrow(MealItemNotFoundException::new);
    }
}
