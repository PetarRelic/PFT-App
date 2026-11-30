package com.pftapp.application.testing;

import com.pftapp.application.account.UserId;
import com.pftapp.application.progress.DailyLogStore;
import com.pftapp.domain.progress.DayLog;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

public class InMemoryDailyLogs implements DailyLogStore {

    private final Map<UserId, TreeMap<LocalDate, DayLog>> logs = new HashMap<>();

    @Override
    public List<DayLog> all(UserId userId) {
        return List.copyOf(logs.getOrDefault(userId, new TreeMap<>()).values());
    }

    @Override
    public void save(UserId userId, DayLog log) {
        logs.computeIfAbsent(userId, id -> new TreeMap<>()).put(log.date(), log);
    }

    @Override
    public void delete(UserId userId, LocalDate date) {
        logs.getOrDefault(userId, new TreeMap<>()).remove(date);
    }
}
