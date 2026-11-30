package com.pftapp.application.testing;

import com.pftapp.application.account.UserId;
import com.pftapp.application.meals.FoodEntry;
import com.pftapp.application.meals.FoodEntryStore;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

public class InMemoryFoodEntries implements FoodEntryStore {

    private final Map<UserId, Map<UUID, FoodEntry>> entries = new HashMap<>();

    @Override
    public void save(UserId userId, FoodEntry entry) {
        entries.computeIfAbsent(userId, id -> new LinkedHashMap<>()).put(entry.id(), entry);
    }

    @Override
    public Optional<FoodEntry> find(UserId userId, UUID entryId) {
        return Optional.ofNullable(of(userId).get(entryId));
    }

    @Override
    public void delete(UserId userId, UUID entryId) {
        of(userId).remove(entryId);
    }

    @Override
    public List<FoodEntry> between(UserId userId, LocalDate from, LocalDate to) {
        return new ArrayList<>(of(userId).values()).stream()
                .filter(entry -> !entry.date().isBefore(from) && !entry.date().isAfter(to))
                .toList();
    }

    @Override
    public List<FoodEntry> all(UserId userId) {
        return of(userId).values().stream().sorted(Comparator.comparing(FoodEntry::date)).toList();
    }

    private Map<UUID, FoodEntry> of(UserId userId) {
        return entries.getOrDefault(userId, Map.of());
    }
}
