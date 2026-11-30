package com.pftapp.application.meals;

import com.pftapp.application.account.UserId;
import com.pftapp.domain.food.Portion;

import java.time.LocalDate;
import java.util.UUID;

/** Adds, changes and removes entries of a day (MEAL-02b, MEAL-02c, MEAL-03, DAY-1 to DAY-6). */
public class LogFood {

    private final MealData data;
    private final FoodEntryStore entries;
    private final FoodDayStore days;

    public LogFood(MealData data, FoodEntryStore entries, FoodDayStore days) {
        this.data = data;
        this.entries = entries;
        this.days = days;
    }

    public FoodEntry add(UserId userId, LocalDate date, EntryRequest request) {
        UserMeals user = data.load(userId);
        ShowMealDay.Dates.requireEatable(date, data.today(), request.eaten());
        requireValidAmount(request.kind(), request.amount());
        LoggableItem item = data.item(userId, request.kind(), request.refId())
                .orElseThrow(() -> new MealInvalidException(new MealProblem(MealRule.UNKNOWN_ITEM, "refId")));

        FoodEntry entry = new FoodEntry(UUID.randomUUID(), date, request.mealType(), request.kind(), request.refId(),
                item.nameSr(), item.nameEn(), request.amount(), item.perUnit().times(request.amount()), request.eaten(),
                user.filter().allergenWarning(item.allergens()));
        entries.save(userId, entry);
        if (days.filledFromTemplate(userId, date).isEmpty()) {
            days.markStarted(userId, date, false);
        }
        return entry;
    }

    public FoodEntry change(UserId userId, UUID entryId, EntryChange change) {
        data.load(userId);
        FoodEntry entry = entries.find(userId, entryId).orElseThrow(MealItemNotFoundException::new);
        ShowMealDay.Dates.requireEatable(entry.date(), data.today(), change.eaten());
        requireValidAmount(entry.kind(), change.amount());
        FoodEntry changed = entry.changed(change.mealType(), change.amount(), change.eaten());
        entries.save(userId, changed);
        return changed;
    }

    public void delete(UserId userId, UUID entryId) {
        entries.find(userId, entryId).orElseThrow(MealItemNotFoundException::new);
        entries.delete(userId, entryId);
    }

    /** MEAL-4, DAY-1. */
    private static void requireValidAmount(EntryKind kind, double amount) {
        boolean valid = kind.inGrams() ? Portion.isValidGrams(amount) : Portion.isValid(amount);
        if (!valid) {
            throw new MealInvalidException(new MealProblem(MealRule.PORTION_OUT_OF_RANGE, "amount"));
        }
    }
}
