package com.pftapp.application.foodlog;

import com.pftapp.application.AllOrNothing;
import com.pftapp.application.account.InputProblem;
import com.pftapp.application.account.InvalidInputException;
import com.pftapp.application.account.UserId;
import com.pftapp.application.meals.EntryKind;
import com.pftapp.application.meals.EntryRequest;
import com.pftapp.application.meals.FoodEntry;
import com.pftapp.application.meals.LogFood;
import com.pftapp.application.meals.MealData;
import com.pftapp.application.meals.MyFoodRequest;
import com.pftapp.application.meals.MyFoods;
import com.pftapp.domain.food.MyFoodSource;
import com.pftapp.domain.foodlog.EstimatedFood;
import com.pftapp.domain.foodlog.MealText;

import java.time.Clock;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.OptionalDouble;

/** AIL-4, AIL-11, CCH-3: saves the estimates as my foods, logs every row and remembers the phrase, all or nothing. */
public class ConfirmDraft {

    private final MealData data;
    private final MyFoods myFoods;
    private final LogFood logFood;
    private final DraftCache cache;
    private final MealTextInterpreter interpreter;
    private final AllOrNothing allOrNothing;
    private final Clock clock;

    public ConfirmDraft(MealData data, MyFoods myFoods, LogFood logFood, DraftCache cache, MealTextInterpreter interpreter,
                        AllOrNothing allOrNothing, Clock clock) {
        this.data = data;
        this.myFoods = myFoods;
        this.logFood = logFood;
        this.cache = cache;
        this.interpreter = interpreter;
        this.allOrNothing = allOrNothing;
        this.clock = clock;
    }

    public List<FoodEntry> confirm(UserId userId, DraftConfirmation confirmation) {
        MealText text = confirmation.request().validText();
        if (confirmation.rows().isEmpty() || confirmation.rows().size() > MealDraft.MAX_ROWS) {
            throw new InvalidInputException(List.of(InputProblem.length("rows", 1, MealDraft.MAX_ROWS)));
        }
        List<FoodEntry> entries = new ArrayList<>();
        allOrNothing.run(() -> {
            List<CachedDraft.Row> rows = withSavedFoods(userId, confirmation.rows());
            rows.forEach(row -> entries.add(log(userId, confirmation.request(), row)));
            cache.save(userId, key(text, confirmation.request().language()), new CachedDraft(rows, clock.instant()));
        });
        return entries;
    }

    private DraftCacheKey key(MealText text, AppLanguage language) {
        return DraftCacheKey.of(text, language, interpreter.promptVersion(), data.catalogue().version());
    }

    /** AIL-11: the same estimate twice in one draft becomes one my food. */
    private List<CachedDraft.Row> withSavedFoods(UserId userId, List<ConfirmedRow> confirmed) {
        Map<MyFoodRequest, String> savedIds = new HashMap<>();
        List<CachedDraft.Row> rows = new ArrayList<>();
        for (ConfirmedRow row : confirmed) {
            rows.add(switch (row) {
                case ConfirmedRow.Known known -> new CachedDraft.Row(known.foodId(), known.grams(), known.amountSource());
                case ConfirmedRow.Estimate estimate -> {
                    String foodId = savedIds.computeIfAbsent(asMyFood(estimate), request -> myFoods.add(userId, request).foodId());
                    yield new CachedDraft.Row(foodId, estimate.food().grams(), estimate.food().amountSource());
                }
            });
        }
        return rows;
    }

    private static MyFoodRequest asMyFood(ConfirmedRow.Estimate estimate) {
        EstimatedFood food = estimate.food();
        return new MyFoodRequest(food.name(), food.per100g(), OptionalDouble.empty(), Optional.empty(), food.group(),
                food.allergens(), MyFoodSource.AI_ESTIMATE, estimate.confirmedOdd());
    }

    /** DAY-3: a row on a future day is planned, not eaten. */
    private FoodEntry log(UserId userId, DraftRequest request, CachedDraft.Row row) {
        boolean eaten = !request.date().isAfter(data.today());
        return logFood.add(userId, request.date(),
                new EntryRequest(request.mealType(), EntryKind.FOOD, row.foodId(), row.grams(), eaten));
    }
}
