package com.pftapp.application.testing;

import com.pftapp.application.account.UserId;
import com.pftapp.application.meals.FoodDayStore;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

public class InMemoryFoodDays implements FoodDayStore {

    private final Map<UserId, Map<LocalDate, Boolean>> days = new HashMap<>();

    @Override
    public Optional<Boolean> filledFromTemplate(UserId userId, LocalDate date) {
        return Optional.ofNullable(days.getOrDefault(userId, Map.of()).get(date));
    }

    @Override
    public void markStarted(UserId userId, LocalDate date, boolean fromTemplate) {
        days.computeIfAbsent(userId, id -> new HashMap<>()).put(date, fromTemplate);
    }
}
