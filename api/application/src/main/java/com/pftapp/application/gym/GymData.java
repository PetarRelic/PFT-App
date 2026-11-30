package com.pftapp.application.gym;

import com.pftapp.application.account.AccountNotFoundException;
import com.pftapp.application.account.UserAccounts;
import com.pftapp.application.account.UserId;
import com.pftapp.application.onboarding.AnswersStore;
import com.pftapp.application.onboarding.StepMissingException;
import com.pftapp.domain.gym.ExerciseCatalogue;
import com.pftapp.domain.gym.ExerciseDirectory;
import com.pftapp.domain.gym.ExerciseInfo;
import com.pftapp.domain.onboarding.Answers;
import com.pftapp.domain.onboarding.OnboardingStep;

import java.time.Clock;
import java.time.LocalDate;
import java.util.Optional;

/** Loads what the gym use cases need about one user. Shared by the gym use cases. */
public class GymData {

    private final UserAccounts accounts;
    private final AnswersStore answers;
    private final TrainingScheduleStore schedules;
    private final WorkoutStore workouts;
    private final OwnExerciseStore ownExercises;
    private final ExerciseCatalogue catalogue;
    private final Clock clock;

    public GymData(UserAccounts accounts, AnswersStore answers, TrainingScheduleStore schedules, WorkoutStore workouts,
                   OwnExerciseStore ownExercises, ExerciseCatalogue catalogue, Clock clock) {
        this.accounts = accounts;
        this.answers = answers;
        this.schedules = schedules;
        this.workouts = workouts;
        this.ownExercises = ownExercises;
        this.catalogue = catalogue;
        this.clock = clock;
    }

    /** The user's plan inputs. The questionnaire must be complete (PRF-00f). */
    UserGym load(UserId userId) {
        Answers userAnswers = answersOf(userId);
        if (!userAnswers.isComplete()) {
            throw new StepMissingException(OnboardingStep.SUMMARY);
        }
        return new UserGym(userAnswers, schedules.load(userId), workouts.all(userId), catalogue);
    }

    /** The user's plan inputs when the questionnaire is complete. */
    Optional<UserGym> loadIfComplete(UserId userId) {
        Answers userAnswers = answersOf(userId);
        return userAnswers.isComplete()
                ? Optional.of(new UserGym(userAnswers, schedules.load(userId), workouts.all(userId), catalogue))
                : Optional.empty();
    }

    void requireAccount(UserId userId) {
        accounts.findById(userId).orElseThrow(AccountNotFoundException::new);
    }

    /** Catalogue exercises and the user's own exercises (GYM-07c). */
    ExerciseDirectory directory(UserId userId) {
        return exerciseId -> catalogue.find(exerciseId)
                .map(exercise -> new ExerciseInfo(exercise.id(), exercise.isBodyweight()))
                .or(() -> ownExercises.all(userId).stream()
                        .filter(own -> own.exerciseId().equals(exerciseId))
                        .findFirst()
                        .map(own -> new ExerciseInfo(own.exerciseId(), own.bodyweight())));
    }

    ExerciseCatalogue catalogue() {
        return catalogue;
    }

    LocalDate today() {
        return LocalDate.now(clock);
    }

    Clock clock() {
        return clock;
    }

    private Answers answersOf(UserId userId) {
        requireAccount(userId);
        return answers.load(userId);
    }
}
