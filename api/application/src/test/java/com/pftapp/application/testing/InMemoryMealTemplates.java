package com.pftapp.application.testing;

import com.pftapp.application.account.UserId;
import com.pftapp.application.meals.DayKind;
import com.pftapp.application.meals.MealTemplate;
import com.pftapp.application.meals.MealTemplateStore;

import java.util.EnumMap;
import java.util.HashMap;
import java.util.Map;

public class InMemoryMealTemplates implements MealTemplateStore {

    private final Map<UserId, Map<DayKind, MealTemplate>> templates = new HashMap<>();

    @Override
    public void save(UserId userId, MealTemplate template) {
        templates.computeIfAbsent(userId, id -> new EnumMap<>(DayKind.class)).put(template.kind(), template);
    }

    @Override
    public void delete(UserId userId, DayKind kind) {
        templates.getOrDefault(userId, new EnumMap<>(DayKind.class)).remove(kind);
    }

    @Override
    public Map<DayKind, MealTemplate> all(UserId userId) {
        return Map.copyOf(templates.getOrDefault(userId, Map.of()));
    }
}
