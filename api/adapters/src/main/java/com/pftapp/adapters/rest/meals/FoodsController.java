package com.pftapp.adapters.rest.meals;

import com.pftapp.application.meals.FindFoods;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Arrays;
import java.util.List;
import java.util.Optional;

/** The food catalogue and the recipes (FOOD-6, MEAL-04a). */
@RestController
public class FoodsController {

    private final FindFoods findFoods;

    public FoodsController(FindFoods findFoods) {
        this.findFoods = findFoods;
    }

    @GetMapping("/api/foods")
    List<FoodResponse> foods(@RequestParam Optional<String> query, @RequestParam Optional<String> ids) {
        var foods = ids.isPresent()
                ? findFoods.byIds(Arrays.stream(ids.get().split(",")).map(String::strip).toList())
                : findFoods.search(query.orElse(""));
        return foods.stream().map(FoodResponse::from).toList();
    }

    @GetMapping("/api/recipes/{recipeId}")
    RecipeResponse recipe(@PathVariable String recipeId) {
        return RecipeResponse.from(findFoods.recipe(recipeId));
    }
}
