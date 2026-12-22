package com.pftapp.application.foodlog;

import com.pftapp.application.account.Entitlement;
import com.pftapp.application.account.Entitlements;
import com.pftapp.application.account.UserId;
import com.pftapp.application.meals.MealData;
import com.pftapp.application.meals.MyFoodStore;
import com.pftapp.application.meals.UserFoods;
import com.pftapp.domain.food.Food;
import com.pftapp.domain.food.MealType;
import com.pftapp.domain.foodlog.DraftCachePolicy;
import com.pftapp.domain.foodlog.DraftRow;
import com.pftapp.domain.foodlog.MealText;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** AIL-1: turns a sentence into a draft. A phrase confirmed before never reaches the AI (CCH-2). Logs no food (AIL-2). */
public class DraftMealFromText {

    /** AIL-8, decided in Q3. */
    static final int MAX_AI_REQUESTS_A_DAY = 30;

    private final Entitlements entitlements;
    private final MealData data;
    private final UserFoods foods;
    private final MyFoodStore myFoods;
    private final DraftCache cache;
    private final AiDailyUsage dailyUsage;
    private final EstimateFoods estimateFoods;
    private final AiRequestLog log;
    private final Clock clock;

    public DraftMealFromText(Entitlements entitlements, MealData data, UserFoods foods, MyFoodStore myFoods, DraftCache cache,
                             AiDailyUsage dailyUsage, EstimateFoods estimateFoods, AiRequestLog log, Clock clock) {
        this.entitlements = entitlements;
        this.data = data;
        this.foods = foods;
        this.myFoods = myFoods;
        this.cache = cache;
        this.dailyUsage = dailyUsage;
        this.estimateFoods = estimateFoods;
        this.log = log;
        this.clock = clock;
    }

    public MealDraft draft(UserId userId, DraftRequest request) {
        if (!entitlements.has(userId, Entitlement.AI_FOOD_LOG)) {
            throw new PaidFeatureException();
        }
        MealText text = request.validText();
        List<MealType> meals = data.mealsOn(userId, request.date());
        EstimatedMeal meal = fromCache(userId, text, request.language())
                .orElseGet(() -> fromAi(userId, text, request.language()));
        MealType mealType = text.namedMeal().filter(meals::contains).orElse(request.mealType());
        return new MealDraft(mealType, request.date(), meal.rows(), meal.couldNotWorkOut());
    }

    private Optional<EstimatedMeal> fromCache(UserId userId, MealText text, AppLanguage language) {
        Instant start = clock.instant();
        DraftCacheKey key = DraftCacheKey.of(text, language, estimateFoods.promptVersion(), data.catalogue().version());
        Optional<CachedDraft> cached = cache.find(userId, key)
                .filter(draft -> DraftCachePolicy.isFresh(draft.confirmedAt(), start));
        if (cached.isEmpty()) {
            return Optional.empty();
        }
        List<DraftRow> rows = cached.get().rows().stream().flatMap(row -> known(userId, row).stream()).toList();
        if (rows.size() < cached.get().rows().size()) {
            cache.delete(userId, key);
            return Optional.empty();
        }
        report(true, 0, AiUsage.NONE, AiOutcome.DRAFTED, start);
        return Optional.of(new EstimatedMeal(rows, List.of(), 0, AiUsage.NONE));
    }

    /** CCH-5: empty when the food was deleted. */
    private Optional<DraftRow> known(UserId userId, CachedDraft.Row row) {
        Optional<Food> food = foods.find(userId, row.foodId());
        return food.map(found -> new DraftRow.Known(found, row.grams(), row.amountSource()));
    }

    private EstimatedMeal fromAi(UserId userId, MealText text, AppLanguage language) {
        if (!dailyUsage.takeOne(userId, data.today(), MAX_AI_REQUESTS_A_DAY)) {
            throw new AiLimitReachedException();
        }
        Instant start = clock.instant();
        try {
            EstimatedMeal meal = estimateFoods.estimate(text, language, myFoods.all(userId));
            report(false, meal.calls(), meal.usage(), outcome(meal), start);
            return meal;
        } catch (AiUnavailableException e) {
            report(false, 1, e.usage(), AiOutcome.UNAVAILABLE, start);
            throw e;
        }
    }

    private static AiOutcome outcome(EstimatedMeal meal) {
        if (!meal.rows().isEmpty()) {
            return AiOutcome.DRAFTED;
        }
        return meal.couldNotWorkOut().isEmpty() ? AiOutcome.NO_FOOD : AiOutcome.NOTHING_WORKED_OUT;
    }

    private void report(boolean cacheHit, int calls, AiUsage usage, AiOutcome outcome, Instant start) {
        log.report(new AiRequestReport(UUID.randomUUID(), estimateFoods.model(), cacheHit, calls, usage, outcome,
                Duration.between(start, clock.instant())));
    }
}
