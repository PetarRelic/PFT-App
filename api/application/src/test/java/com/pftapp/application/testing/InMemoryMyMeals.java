package com.pftapp.application.testing;

import com.pftapp.application.account.UserId;
import com.pftapp.application.meals.MyMealStore;
import com.pftapp.application.meals.StoredMyMeal;

import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

public class InMemoryMyMeals implements MyMealStore {

    private final Map<UserId, Map<String, StoredMyMeal>> meals = new HashMap<>();

    @Override
    public void save(UserId userId, StoredMyMeal meal) {
        meals.computeIfAbsent(userId, id -> new LinkedHashMap<>()).put(meal.id(), meal);
    }

    @Override
    public Optional<StoredMyMeal> find(UserId userId, String mealId) {
        return Optional.ofNullable(meals.getOrDefault(userId, Map.of()).get(mealId));
    }

    @Override
    public void delete(UserId userId, String mealId) {
        meals.getOrDefault(userId, new HashMap<>()).remove(mealId);
    }

    @Override
    public List<StoredMyMeal> all(UserId userId) {
        return List.copyOf(meals.getOrDefault(userId, Map.of()).values());
    }
}
