package com.pftapp.app;

import com.pftapp.adapters.persistence.progress.JdbcDailyLogs;
import com.pftapp.adapters.persistence.progress.JdbcPlanChanges;
import com.pftapp.adapters.rest.progress.ProgressController;
import com.pftapp.application.account.UserAccounts;
import com.pftapp.application.gym.GetWorkouts;
import com.pftapp.application.gym.OwnExercises;
import com.pftapp.application.gym.ShowPlan;
import com.pftapp.application.onboarding.AnswersStore;
import com.pftapp.application.onboarding.CalorieAdjustments;
import com.pftapp.application.onboarding.WeightListener;
import com.pftapp.application.progress.AcceptedChanges;
import com.pftapp.application.progress.AnswerCheckIn;
import com.pftapp.application.progress.DailyLogStore;
import com.pftapp.application.progress.FoodLog;
import com.pftapp.application.progress.LogDay;
import com.pftapp.application.progress.PlanChangeStore;
import com.pftapp.application.progress.ProgressData;
import com.pftapp.application.progress.RecordWeight;
import com.pftapp.application.progress.ShowProgress;
import com.pftapp.application.progress.ShowWeek;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.time.Clock;

/** Wires the progress use cases to their adapters (milestone 5). */
@Configuration(proxyBeanMethods = false)
class ProgressConfiguration {

    @Bean
    DailyLogStore dailyLogStore(JdbcClient jdbc) {
        return new JdbcDailyLogs(jdbc);
    }

    @Bean
    PlanChangeStore planChangeStore(JdbcClient jdbc) {
        return new JdbcPlanChanges(jdbc);
    }

    /** Food logging comes in milestone 6; until then no day counts as logged (decision 2, ADJ-9). */
    @Bean
    FoodLog foodLog() {
        return (userId, from, to) -> 0;
    }

    @Bean
    WeightListener weightListener(DailyLogStore logs) {
        return new RecordWeight(logs);
    }

    @Bean
    CalorieAdjustments calorieAdjustments(PlanChangeStore changes) {
        return new AcceptedChanges(changes);
    }

    @Bean
    ProgressData progressData(UserAccounts accounts, AnswersStore answers, DailyLogStore logs, PlanChangeStore changes,
                              FoodLog foodLog, Clock clock) {
        return new ProgressData(accounts, answers, logs, changes, foodLog, clock);
    }

    @Bean
    LogDay logDay(ProgressData data, DailyLogStore logs, AnswersStore answers, PlanChangeStore changes) {
        return new LogDay(data, logs, answers, changes);
    }

    @Bean
    ShowProgress showProgress(ProgressData data) {
        return new ShowProgress(data);
    }

    @Bean
    ShowWeek showWeek(ProgressData data, ShowPlan showPlan, GetWorkouts getWorkouts, OwnExercises exercises) {
        return new ShowWeek(data, showPlan, getWorkouts, exercises);
    }

    @Bean
    AnswerCheckIn answerCheckIn(ProgressData data, PlanChangeStore changes) {
        return new AnswerCheckIn(data, changes);
    }

    @Bean
    ProgressController progressController(LogDay logDay, ShowProgress showProgress, ShowWeek showWeek,
                                          AnswerCheckIn answerCheckIn) {
        return new ProgressController(logDay, showProgress, showWeek, answerCheckIn);
    }
}
