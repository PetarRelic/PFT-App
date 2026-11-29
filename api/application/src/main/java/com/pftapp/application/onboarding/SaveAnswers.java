package com.pftapp.application.onboarding;

import com.pftapp.application.account.UserAccounts;
import com.pftapp.application.account.UserId;
import com.pftapp.domain.onboarding.Answers;
import com.pftapp.domain.onboarding.BodyData;
import com.pftapp.domain.onboarding.FoodChoice;
import com.pftapp.domain.onboarding.GoalChoice;
import com.pftapp.domain.onboarding.HealthChoice;
import com.pftapp.domain.onboarding.OnboardingStep;
import com.pftapp.domain.onboarding.TrainingChoice;
import com.pftapp.domain.profile.ValidationError;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.function.UnaryOperator;

/**
 * Saves one questionnaire step (PRF-00c) or a profile edit (PRF-05). During the questionnaire only the
 * saved step's rules apply; after completion every step's rules apply (PRF-05c) and the plan date moves
 * to today, so the goal date is worked out again (PRF-05b).
 */
public class SaveAnswers {

    private final UserAnswers userAnswers;
    private final Clock clock;

    public SaveAnswers(UserAccounts accounts, AnswersStore store, Clock clock) {
        this.userAnswers = new UserAnswers(accounts, store);
        this.clock = clock;
    }

    public Answers load(UserId userId) {
        return userAnswers.load(userId);
    }

    public Answers saveBody(UserId userId, BodyData body) {
        return save(userId, OnboardingStep.BODY, answers -> answers.withBody(body));
    }

    public Answers saveGoal(UserId userId, GoalChoice goal) {
        return save(userId, OnboardingStep.GOAL, answers -> answers.withGoal(goal));
    }

    public Answers saveTraining(UserId userId, TrainingChoice training) {
        return save(userId, OnboardingStep.TRAINING, answers -> answers.withTraining(training));
    }

    public Answers saveFood(UserId userId, FoodChoice food) {
        return save(userId, OnboardingStep.FOOD, answers -> answers.withFood(food));
    }

    public Answers saveHealth(UserId userId, HealthAnswer health) {
        HealthChoice choice = new HealthChoice(health.conditions(), health.acceptedDisclaimerVersion(), clock.instant());
        return save(userId, OnboardingStep.HEALTH, answers -> answers.withHealth(choice));
    }

    private Answers save(UserId userId, OnboardingStep step, UnaryOperator<Answers> change) {
        Answers current = userAnswers.load(userId);
        StepMissingException.requireStepsBefore(current, step);
        LocalDate today = LocalDate.now(clock);
        Answers changed = change.apply(current);

        List<ValidationError> errors = current.isComplete()
                ? userAnswers.questionnaire().allErrors(changed, today)
                : userAnswers.questionnaire().errorsFor(changed, step, today);
        userAnswers.refuseIfAny(errors, changed);

        Answers saved = current.isComplete() ? changed.completedOn(today) : changed;
        userAnswers.save(userId, saved);
        return saved;
    }
}
