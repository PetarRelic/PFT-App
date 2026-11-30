package com.pftapp.application.gym;

import com.pftapp.application.account.UserId;
import com.pftapp.application.onboarding.HealthAnswer;
import com.pftapp.application.testing.TestApplication;
import com.pftapp.domain.account.EmailAddress;
import com.pftapp.domain.calories.Pace;
import com.pftapp.domain.gym.LoggedExercise;
import com.pftapp.domain.gym.SessionType;
import com.pftapp.domain.gym.SetResult;
import com.pftapp.domain.gym.Workout;
import com.pftapp.domain.macros.CarbStyle;
import com.pftapp.domain.onboarding.BodyData;
import com.pftapp.domain.onboarding.DietType;
import com.pftapp.domain.onboarding.Disclaimer;
import com.pftapp.domain.onboarding.Equipment;
import com.pftapp.domain.onboarding.FoodChoice;
import com.pftapp.domain.onboarding.GoalChoice;
import com.pftapp.domain.onboarding.TrainingChoice;
import com.pftapp.domain.profile.ActivityLevel;
import com.pftapp.domain.profile.Experience;
import com.pftapp.domain.profile.Sex;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Arrays;
import java.util.EnumSet;
import java.util.List;
import java.util.Optional;
import java.util.OptionalInt;
import java.util.Set;
import java.util.UUID;

/** A user who finished onboarding on Tuesday 1 Dec 2026 (week 1 starts Monday 30 Nov). */
final class GymFixtures {

    static final LocalDate MONDAY = LocalDate.of(2026, 11, 30);
    static final LocalDate TUESDAY = MONDAY.plusDays(1);

    private GymFixtures() {
    }

    static TrainingChoice training(int days, Experience experience) {
        return new TrainingChoice(days, 60, experience, EnumSet.allOf(Equipment.class));
    }

    static UserId onboardedUser(TestApplication app, String email, TrainingChoice training) {
        app.signUp.signUp(email, "squat-every-day");
        UserId user = app.accounts.findByEmail(new EmailAddress(email)).orElseThrow().id();
        app.saveAnswers.saveBody(user, new BodyData(Sex.MALE, LocalDate.of(1991, 6, 15), 180, 95, ActivityLevel.MODERATE));
        app.saveAnswers.saveGoal(user, new GoalChoice(85, Pace.THREE_QUARTERS_PERCENT));
        app.saveAnswers.saveTraining(user, training);
        app.saveAnswers.saveFood(user, new FoodChoice(DietType.OMNIVORE, Set.of(), Set.of(), 4, CarbStyle.BALANCED));
        app.saveAnswers.saveHealth(user, new HealthAnswer(Set.of(), Disclaimer.CURRENT_VERSION));
        app.completeOnboarding.complete(user);
        return user;
    }

    static Instant morningOf(LocalDate date) {
        return date.atTime(7, 0).toInstant(ZoneOffset.UTC);
    }

    static LoggedExercise sets(String exerciseId, double loadKg, int... reps) {
        List<SetResult> sets = Arrays.stream(reps).mapToObj(rep -> SetResult.of(loadKg, rep)).toList();
        return new LoggedExercise(exerciseId, Optional.empty(), false, OptionalInt.empty(), sets);
    }

    static Workout planned(LocalDate date, SessionType type, LoggedExercise... exercises) {
        return new Workout(UUID.randomUUID(), date, Optional.of(type), morningOf(date), false, false, List.of(exercises));
    }

    static Workout own(LocalDate date, LoggedExercise... exercises) {
        return new Workout(UUID.randomUUID(), date, Optional.empty(), morningOf(date), false, false, List.of(exercises));
    }
}
