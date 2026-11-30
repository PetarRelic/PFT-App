package com.pftapp.application.meals;

import com.pftapp.application.account.UserId;

import java.util.List;
import java.util.Optional;

/** Port: the user's own meals (MEAL-9, DAT-9). */
public interface MyMealStore {

    void save(UserId userId, StoredMyMeal meal);

    Optional<StoredMyMeal> find(UserId userId, String mealId);

    void delete(UserId userId, String mealId);

    /** In the order they were saved first. */
    List<StoredMyMeal> all(UserId userId);
}
