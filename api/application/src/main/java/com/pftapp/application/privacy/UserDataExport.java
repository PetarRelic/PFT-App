package com.pftapp.application.privacy;

import com.pftapp.application.account.GrantedEntitlement;
import com.pftapp.application.gym.OwnExercise;
import com.pftapp.application.gym.TrainingSchedule;
import com.pftapp.application.meals.FoodEntry;
import com.pftapp.application.meals.MealTemplate;
import com.pftapp.application.progress.PlanChange;
import com.pftapp.application.stepsync.StepSyncKeyView;
import com.pftapp.domain.food.MyFood;
import com.pftapp.domain.gym.Workout;
import com.pftapp.domain.onboarding.Answers;
import com.pftapp.domain.onboarding.PlanTargets;
import com.pftapp.domain.progress.DayLog;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

/**
 * PRIV-01c: everything the app stores about one user, made at {@code exportedAt} on {@code date} (Serbian time).
 * Targets are missing until the onboarding answers allow them to be worked out.
 */
public record UserDataExport(
        Instant exportedAt,
        LocalDate date,
        AccountData account,
        Answers answers,
        Optional<PlanTargets> targets,
        TrainingSchedule trainingSchedule,
        List<OwnExercise> ownExercises,
        List<Workout> workouts,
        List<DayLog> dailyLogs,
        List<PlanChange> planChanges,
        List<FoodEntry> foodEntries,
        List<ExportedMyMeal> myMeals,
        List<MealTemplate> mealTemplates,
        Optional<StepSyncKeyView> stepSyncKey,
        List<MyFood> myFoods,
        List<GrantedEntitlement> entitlements) {
}
