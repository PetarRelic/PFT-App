package com.pftapp.application.privacy;

import com.pftapp.application.account.Entitlements;
import com.pftapp.application.account.UserAccounts;
import com.pftapp.application.gym.OwnExerciseStore;
import com.pftapp.application.gym.TrainingScheduleStore;
import com.pftapp.application.gym.WorkoutStore;
import com.pftapp.application.meals.FoodEntryStore;
import com.pftapp.application.meals.MealTemplateStore;
import com.pftapp.application.meals.MyFoodStore;
import com.pftapp.application.meals.MyMealStore;
import com.pftapp.application.onboarding.AnswersStore;
import com.pftapp.application.progress.DailyLogStore;
import com.pftapp.application.progress.PlanChangeStore;
import com.pftapp.application.stepsync.StepSyncKeys;

/** PRIV-01f: every store that holds a user's data. A new store must be added here to be exported. */
public record UserDataSources(
        UserAccounts accounts,
        AnswersStore answers,
        TrainingScheduleStore schedules,
        OwnExerciseStore ownExercises,
        WorkoutStore workouts,
        DailyLogStore dailyLogs,
        PlanChangeStore planChanges,
        FoodEntryStore foodEntries,
        MyMealStore myMeals,
        MealTemplateStore mealTemplates,
        StepSyncKeys stepSyncKeys,
        MyFoodStore myFoods,
        Entitlements entitlements) {
}
