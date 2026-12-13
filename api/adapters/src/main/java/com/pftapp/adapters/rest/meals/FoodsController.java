package com.pftapp.adapters.rest.meals;

import com.pftapp.adapters.rest.CurrentUser;
import com.pftapp.application.meals.FindFoods;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Arrays;
import java.util.List;
import java.util.Optional;

/** The user's my foods and the food catalogue, and the recipes (FOOD-6, UFD-3, MEAL-04a). */
@RestController
public class FoodsController {

    private final FindFoods findFoods;

    public FoodsController(FindFoods findFoods) {
        this.findFoods = findFoods;
    }

    @GetMapping("/api/foods")
    List<FoodResponse> foods(@AuthenticationPrincipal Jwt accessToken, @RequestParam Optional<String> query,
                             @RequestParam Optional<String> ids) {
        var user = CurrentUser.of(accessToken);
        var foods = ids.isPresent()
                ? findFoods.byIds(user, Arrays.stream(ids.get().split(",")).map(String::strip).toList())
                : findFoods.search(user, query.orElse(""));
        return foods.stream().map(FoodResponse::from).toList();
    }

    @GetMapping("/api/recipes/{recipeId}")
    RecipeResponse recipe(@PathVariable String recipeId) {
        return RecipeResponse.from(findFoods.recipe(recipeId));
    }
}
