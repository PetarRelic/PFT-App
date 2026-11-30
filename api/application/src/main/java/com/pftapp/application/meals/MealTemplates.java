package com.pftapp.application.meals;

import com.pftapp.application.account.InputProblem;
import com.pftapp.application.account.InvalidInputException;
import com.pftapp.application.account.UserId;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/** MEAL-10a: the usual training day and rest day, saved from a day's entries. */
public class MealTemplates {

    private final MealData data;
    private final FoodEntryStore entries;
    private final MealTemplateStore store;

    public MealTemplates(MealData data, FoodEntryStore entries, MealTemplateStore store) {
        this.data = data;
        this.entries = entries;
        this.store = store;
    }

    public Map<DayKind, MealTemplate> all(UserId userId) {
        data.load(userId);
        return store.all(userId);
    }

    /** Saving again replaces the template. A day with no entries cannot be a template. */
    public MealTemplate saveFromDay(UserId userId, DayKind kind, LocalDate date) {
        data.load(userId);
        List<TemplateEntry> dayEntries = entries.between(userId, date, date).stream()
                .map(entry -> new TemplateEntry(entry.mealType(), entry.kind(), entry.refId(), entry.nameSr(),
                        entry.nameEn(), entry.amount(), entry.nutrients(), entry.allergenWarning()))
                .toList();
        if (dayEntries.isEmpty()) {
            throw new InvalidInputException(List.of(InputProblem.format("fromDate")));
        }
        MealTemplate template = new MealTemplate(kind, dayEntries);
        store.save(userId, template);
        return template;
    }

    public void delete(UserId userId, DayKind kind) {
        data.load(userId);
        store.delete(userId, kind);
    }
}
