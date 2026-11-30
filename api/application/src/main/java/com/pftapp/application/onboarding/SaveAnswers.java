package com.pftapp.application.onboarding;

import com.pftapp.application.account.InputProblem;
import com.pftapp.application.account.InvalidInputException;
import com.pftapp.application.account.UserAccounts;
import com.pftapp.application.account.UserId;
import com.pftapp.domain.food.FoodCatalogue;
import com.pftapp.domain.food.FoodChoiceCheck;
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
    private final WeightListener weightListener;
    private final FoodCatalogue catalogue;
    private final Clock clock;

    public SaveAnswers(UserAccounts accounts, AnswersStore store, WeightListener weightListener, FoodCatalogue catalogue,
                       Clock clock) {
        this.userAnswers = new UserAnswers(accounts, store);
        this.weightListener = weightListener;
        this.catalogue = catalogue;
        this.clock = clock;
    }

    public Answers load(UserId userId) {
        return userAnswers.load(userId);
    }

    /** LOG-4: after the questionnaire, a changed weight is also today's weight entry. */
    public Answers saveBody(UserId userId, BodyData body) {
        Answers before = userAnswers.load(userId);
        Answers saved = save(userId, OnboardingStep.BODY, answers -> answers.withBody(body));
        boolean weightChanged = before.body().map(old -> old.weightKg() != body.weightKg()).orElse(true);
        if (before.isComplete() && weightChanged) {
            weightListener.weightSaved(userId, LocalDate.now(clock), body.weightKg());
        }
        return saved;
    }

    public Answers saveGoal(UserId userId, GoalChoice goal) {
        return save(userId, OnboardingStep.GOAL, answers -> answers.withGoal(goal));
    }

    public Answers saveTraining(UserId userId, TrainingChoice training) {
        return save(userId, OnboardingStep.TRAINING, answers -> answers.withTraining(training));
    }

    /** PRF-04e, PRF-04f: disliked foods are catalogue foods and exceptions belong to a disliked group. */
    public Answers saveFood(UserId userId, FoodChoice food) {
        List<String> problems = FoodChoiceCheck.problems(food, catalogue);
        if (!problems.isEmpty()) {
            throw new InvalidInputException(problems.stream().map(InputProblem::format).toList());
        }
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
