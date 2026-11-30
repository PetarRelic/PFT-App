package com.pftapp.application.meals;

import com.pftapp.application.account.UserId;

import java.util.Map;

/** Port: the user's day templates (MEAL-10, DAT-9). */
public interface MealTemplateStore {

    void save(UserId userId, MealTemplate template);

    void delete(UserId userId, DayKind kind);

    Map<DayKind, MealTemplate> all(UserId userId);
}
