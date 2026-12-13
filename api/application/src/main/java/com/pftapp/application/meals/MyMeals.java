package com.pftapp.application.meals;

import com.pftapp.application.account.InputProblem;
import com.pftapp.application.account.InvalidInputException;
import com.pftapp.application.account.UserId;
import com.pftapp.domain.food.Ingredient;
import com.pftapp.domain.food.MyMeal;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** The user's own meals (MEAL-9). */
public class MyMeals {

    private final MealData data;
    private final MyMealStore store;

    public MyMeals(MealData data, MyMealStore store) {
        this.data = data;
        this.store = store;
    }

    public List<MyMealView> list(UserId userId) {
        data.load(userId);
        return store.all(userId).stream().flatMap(stored -> data.myMeal(userId, stored).stream()).map(MyMealView::new).toList();
    }

    public MyMealView add(UserId userId, MyMealRequest request) {
        data.load(userId);
        return save(userId, UUID.randomUUID().toString(), request);
    }

    public MyMealView change(UserId userId, String mealId, MyMealRequest request) {
        data.load(userId);
        store.find(userId, mealId).orElseThrow(MealItemNotFoundException::new);
        return save(userId, mealId, request);
    }

    /** DAY-4: entries made from it keep their values. */
    public void delete(UserId userId, String mealId) {
        store.find(userId, mealId).orElseThrow(MealItemNotFoundException::new);
        store.delete(userId, mealId);
    }

    /** MEAL-09a. */
    private MyMealView save(UserId userId, String mealId, MyMealRequest request) {
        List<Optional<Ingredient>> ingredients = request.ingredients().stream()
                .map(ingredient -> data.food(userId, ingredient.foodId())
                        .map(food -> new Ingredient(food, ingredient.grams())))
                .toList();
        if (ingredients.stream().anyMatch(Optional::isEmpty)) {
            throw new InvalidInputException(List.of(InputProblem.format("ingredients")));
        }
        List<Ingredient> found = ingredients.stream().map(Optional::orElseThrow).toList();
        List<String> problems = MyMeal.problems(request.name(), request.mealTypes(), found);
        if (!problems.isEmpty()) {
            throw new InvalidInputException(problems.stream().map(InputProblem::format).toList());
        }
        StoredMyMeal stored = new StoredMyMeal(mealId, request.name().strip(), request.mealTypes(), request.ingredients());
        store.save(userId, stored);
        return new MyMealView(data.myMeal(userId, stored).orElseThrow());
    }
}
