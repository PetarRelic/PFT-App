package com.pftapp.app;

import com.pftapp.adapters.rest.privacy.PrivacyController;
import com.pftapp.application.account.Entitlements;
import com.pftapp.application.account.UserAccounts;
import com.pftapp.application.gym.OwnExerciseStore;
import com.pftapp.application.gym.TrainingScheduleStore;
import com.pftapp.application.gym.WorkoutStore;
import com.pftapp.application.meals.FoodEntryStore;
import com.pftapp.application.meals.MealTemplateStore;
import com.pftapp.application.meals.MyFoodStore;
import com.pftapp.application.meals.MyMealStore;
import com.pftapp.application.meals.UserFoods;
import com.pftapp.application.onboarding.AnswersStore;
import com.pftapp.application.onboarding.ShowTargets;
import com.pftapp.application.privacy.ExportUserData;
import com.pftapp.application.privacy.UserDataSources;
import com.pftapp.application.progress.DailyLogStore;
import com.pftapp.application.progress.PlanChangeStore;
import com.pftapp.application.stepsync.StepSyncKeys;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;

/** Wires download my data (milestone 8, PRIV-01) to the stores of every other milestone. */
@Configuration(proxyBeanMethods = false)
class PrivacyConfiguration {

    @Bean
    UserDataSources userDataSources(UserAccounts accounts, AnswersStore answers, TrainingScheduleStore schedules,
                                    OwnExerciseStore ownExercises, WorkoutStore workouts, DailyLogStore dailyLogs,
                                    PlanChangeStore planChanges, FoodEntryStore foodEntries, MyMealStore myMeals,
                                    MealTemplateStore mealTemplates, StepSyncKeys stepSyncKeys,
                                    MyFoodStore myFoods, Entitlements entitlements) {
        return new UserDataSources(accounts, answers, schedules, ownExercises, workouts, dailyLogs, planChanges,
                foodEntries, myMeals, mealTemplates, stepSyncKeys, myFoods, entitlements);
    }

    @Bean
    ExportUserData exportUserData(UserDataSources sources, ShowTargets showTargets, UserFoods foods, Clock clock) {
        return new ExportUserData(sources, showTargets, foods, clock);
    }

    @Bean
    PrivacyController privacyController(ExportUserData exportUserData) {
        return new PrivacyController(exportUserData);
    }
}
