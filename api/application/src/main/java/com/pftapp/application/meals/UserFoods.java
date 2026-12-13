package com.pftapp.application.meals;

import com.pftapp.application.account.UserId;
import com.pftapp.domain.food.Food;
import com.pftapp.domain.food.FoodCatalogue;
import com.pftapp.domain.food.MyFood;

import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;

/** The foods one user can log: the catalogue and their own my foods (UFD-3). */
public class UserFoods {

    private static final int MAX_RESULTS = 20;

    private final FoodCatalogue catalogue;
    private final MyFoodStore myFoods;

    public UserFoods(FoodCatalogue catalogue, MyFoodStore myFoods) {
        this.catalogue = catalogue;
        this.myFoods = myFoods;
    }

    /** A catalogue food, or one of the user's my foods by its my: id. */
    public Optional<Food> find(UserId userId, String foodId) {
        return MyFood.idFrom(foodId)
                .map(id -> myFoods.find(userId, id).map(MyFood::toFood))
                .orElseGet(() -> catalogue.find(foodId));
    }

    /** FOOD-6, UFD-3: the user's own foods that match come first, then the catalogue, 20 in all. */
    public List<Food> search(UserId userId, String query) {
        List<Food> mine = FoodCatalogue.search(myFoods.all(userId).stream().map(MyFood::toFood).toList(), query);
        return Stream.concat(mine.stream(), catalogue.search(query).stream()).limit(MAX_RESULTS).toList();
    }
}
