package com.pftapp.application.privacy;

import com.pftapp.application.account.AccountNotFoundException;
import com.pftapp.application.account.UserAccount;
import com.pftapp.application.account.UserId;
import com.pftapp.application.meals.MealTemplate;
import com.pftapp.application.meals.StoredMyMeal;
import com.pftapp.application.meals.UserFoods;
import com.pftapp.application.onboarding.ShowTargets;
import com.pftapp.application.stepsync.StepSyncKey;
import com.pftapp.domain.food.Food;
import com.pftapp.domain.onboarding.Answers;
import com.pftapp.domain.onboarding.OnboardingStep;
import com.pftapp.domain.onboarding.PlanTargets;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

/** PRIV-01: one file with everything the app stores about me, read only from my own rows (PRIV-01e). */
public class ExportUserData {

    private final UserDataSources sources;
    private final ShowTargets targets;
    private final UserFoods foods;
    private final Clock clock;

    public ExportUserData(UserDataSources sources, ShowTargets targets, UserFoods foods, Clock clock) {
        this.sources = sources;
        this.targets = targets;
        this.foods = foods;
        this.clock = clock;
    }

    public UserDataExport export(UserId userId) {
        UserAccount account = sources.accounts().findById(userId).orElseThrow(AccountNotFoundException::new);
        Answers answers = sources.answers().load(userId);
        Instant now = clock.instant();
        return new UserDataExport(
                now,
                LocalDate.ofInstant(now, clock.getZone()),
                new AccountData(account.email().value(), account.createdAt()),
                answers,
                targetsFor(userId, answers),
                sources.schedules().load(userId),
                sources.ownExercises().all(userId),
                sources.workouts().all(userId),
                sources.dailyLogs().all(userId),
                sources.planChanges().all(userId),
                sources.foodEntries().all(userId),
                sources.myMeals().all(userId).stream().map(meal -> named(userId, meal)).toList(),
                sources.mealTemplates().all(userId).values().stream()
                        .sorted(Comparator.comparing(MealTemplate::kind)).toList(),
                sources.stepSyncKeys().findFor(userId).map(StepSyncKey::view),
                sources.myFoods().all(userId),
                sources.entitlements().of(userId));
    }

    private Optional<PlanTargets> targetsFor(UserId userId, Answers answers) {
        if (!answers.hasAnsweredStepsBefore(OnboardingStep.TRAINING)) {
            return Optional.empty();
        }
        return Optional.of(targets.current(userId));
    }

    private ExportedMyMeal named(UserId userId, StoredMyMeal meal) {
        List<ExportedIngredient> ingredients = meal.ingredients().stream()
                .map(ingredient -> {
                    Optional<Food> food = foods.find(userId, ingredient.foodId());
                    return new ExportedIngredient(ingredient.foodId(), food.map(Food::nameSr), food.map(Food::nameEn),
                            ingredient.grams());
                })
                .toList();
        return new ExportedMyMeal(meal.id(), meal.name(), meal.mealTypes(), ingredients);
    }
}
