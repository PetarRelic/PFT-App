package com.pftapp.app;

import com.pftapp.adapters.persistence.gym.JdbcOwnExercises;
import com.pftapp.adapters.persistence.gym.JdbcTrainingSchedules;
import com.pftapp.adapters.persistence.gym.JdbcWorkouts;
import com.pftapp.adapters.rest.gym.GymController;
import com.pftapp.application.AllOrNothing;
import com.pftapp.application.account.UserAccounts;
import com.pftapp.application.gym.FollowPlan;
import com.pftapp.application.gym.GetWorkouts;
import com.pftapp.application.gym.GymData;
import com.pftapp.application.gym.LogWorkout;
import com.pftapp.application.gym.MoveTrainingDays;
import com.pftapp.application.gym.OwnExerciseStore;
import com.pftapp.application.gym.OwnExercises;
import com.pftapp.application.gym.SaveTraining;
import com.pftapp.application.gym.ShowPlan;
import com.pftapp.application.gym.TrainingScheduleStore;
import com.pftapp.application.gym.WorkoutStore;
import com.pftapp.application.onboarding.AnswersStore;
import com.pftapp.application.onboarding.SaveAnswers;
import com.pftapp.domain.gym.ExerciseCatalogue;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.time.Clock;

/** Wires the gym use cases to their adapters (milestone 4). */
@Configuration(proxyBeanMethods = false)
class GymConfiguration {

    @Bean
    TrainingScheduleStore trainingScheduleStore(JdbcClient jdbc) {
        return new JdbcTrainingSchedules(jdbc);
    }

    @Bean
    WorkoutStore workoutStore(JdbcClient jdbc) {
        return new JdbcWorkouts(jdbc);
    }

    @Bean
    OwnExerciseStore ownExerciseStore(JdbcClient jdbc) {
        return new JdbcOwnExercises(jdbc);
    }

    @Bean
    GymData gymData(UserAccounts accounts, AnswersStore answers, TrainingScheduleStore schedules, WorkoutStore workouts,
                    OwnExerciseStore ownExercises, Clock clock) {
        return new GymData(accounts, answers, schedules, workouts, ownExercises, ExerciseCatalogue.standard(), clock);
    }

    @Bean
    ShowPlan showPlan(GymData data) {
        return new ShowPlan(data);
    }

    @Bean
    MoveTrainingDays moveTrainingDays(GymData data, TrainingScheduleStore schedules) {
        return new MoveTrainingDays(data, schedules);
    }

    @Bean
    SaveTraining saveTraining(SaveAnswers saveAnswers, MoveTrainingDays moveTrainingDays, AllOrNothing allOrNothing) {
        return new SaveTraining(saveAnswers, moveTrainingDays, allOrNothing);
    }

    @Bean
    FollowPlan followPlan(GymData data, TrainingScheduleStore schedules) {
        return new FollowPlan(data, schedules);
    }

    @Bean
    LogWorkout logWorkout(GymData data, WorkoutStore workouts) {
        return new LogWorkout(data, workouts);
    }

    @Bean
    GetWorkouts getWorkouts(GymData data, WorkoutStore workouts) {
        return new GetWorkouts(data, workouts);
    }

    @Bean
    OwnExercises ownExercises(GymData data, OwnExerciseStore ownExercises, WorkoutStore workouts) {
        return new OwnExercises(data, ownExercises, workouts);
    }

    @Bean
    GymController gymController(ShowPlan showPlan, MoveTrainingDays moveTrainingDays, FollowPlan followPlan,
                                LogWorkout logWorkout, GetWorkouts getWorkouts, OwnExercises ownExercises, Clock clock) {
        return new GymController(showPlan, moveTrainingDays, followPlan, logWorkout, getWorkouts, ownExercises, clock);
    }
}
