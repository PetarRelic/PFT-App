package com.pftapp.application.meals;

import com.pftapp.application.account.UserId;
import com.pftapp.application.progress.FoodLog;
import com.pftapp.domain.food.FoodLogRules;

import java.time.LocalDate;
import java.util.List;
import java.util.function.BiPredicate;
import java.util.stream.Stream;

/** The food log for the weekly check-in (DAY-7, DAY-8) and the weekly summary (PROG-03e). */
public class LoggedFood implements FoodLog {

    private final MealData data;
    private final FoodEntryStore entries;

    public LoggedFood(MealData data, FoodEntryStore entries) {
        this.data = data;
        this.entries = entries;
    }

    @Override
    public int daysLogged(UserId userId, LocalDate from, LocalDate to) {
        return countDays(userId, from, to, FoodLogRules::isLogged);
    }

    @Override
    public int daysOnTarget(UserId userId, LocalDate from, LocalDate to) {
        return countDays(userId, from, to, FoodLogRules::isOnTarget);
    }

    private int countDays(UserId userId, LocalDate from, LocalDate to, BiPredicate<Double, Double> rule) {
        UserMeals user = data.load(userId);
        List<FoodEntry> eaten = entries.between(userId, from, to).stream().filter(FoodEntry::eaten).toList();
        return (int) Stream.iterate(from, date -> !date.isAfter(to), date -> date.plusDays(1))
                .filter(date -> eaten.stream().anyMatch(entry -> entry.date().equals(date)))
                .filter(date -> rule.test(eatenKcal(eaten, date),
                        MealData.target(user, data.dayKind(userId, date)).kcal()))
                .count();
    }

    private static double eatenKcal(List<FoodEntry> eaten, LocalDate date) {
        return eaten.stream().filter(entry -> entry.date().equals(date)).mapToDouble(entry -> entry.nutrients().kcal()).sum();
    }
}
