package com.pftapp.application.testing;

import com.pftapp.application.account.UserId;
import com.pftapp.application.meals.MyFoodStore;
import com.pftapp.domain.food.MyFood;
import com.pftapp.domain.scan.Barcode;

import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

public class InMemoryMyFoods implements MyFoodStore {

    private final Map<UserId, Map<String, MyFood>> foods = new HashMap<>();

    @Override
    public void save(UserId userId, MyFood food) {
        foods.computeIfAbsent(userId, id -> new LinkedHashMap<>()).put(food.id(), food);
    }

    @Override
    public Optional<MyFood> find(UserId userId, String id) {
        return Optional.ofNullable(foodsOf(userId).get(id));
    }

    @Override
    public Optional<MyFood> findByBarcode(UserId userId, Barcode barcode) {
        return foodsOf(userId).values().stream().filter(food -> food.barcode().equals(Optional.of(barcode))).findFirst();
    }

    @Override
    public void delete(UserId userId, String id) {
        foods.getOrDefault(userId, new HashMap<>()).remove(id);
    }

    @Override
    public List<MyFood> all(UserId userId) {
        return List.copyOf(foodsOf(userId).values());
    }

    @Override
    public int count(UserId userId) {
        return foodsOf(userId).size();
    }

    private Map<String, MyFood> foodsOf(UserId userId) {
        return foods.getOrDefault(userId, Map.of());
    }
}
