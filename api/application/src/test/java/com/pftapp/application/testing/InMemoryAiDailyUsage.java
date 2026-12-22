package com.pftapp.application.testing;

import com.pftapp.application.account.UserId;
import com.pftapp.application.foodlog.AiDailyUsage;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.Map;

public class InMemoryAiDailyUsage implements AiDailyUsage {

    private record Day(UserId userId, LocalDate date) {
    }

    private final Map<Day, Integer> counts = new HashMap<>();

    @Override
    public boolean takeOne(UserId userId, LocalDate date, int limit) {
        if (count(userId, date) >= limit) {
            return false;
        }
        counts.merge(new Day(userId, date), 1, Integer::sum);
        return true;
    }

    public int count(UserId userId, LocalDate date) {
        return counts.getOrDefault(new Day(userId, date), 0);
    }
}
