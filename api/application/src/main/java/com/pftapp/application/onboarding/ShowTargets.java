package com.pftapp.application.onboarding;

import com.pftapp.application.account.UserAccounts;
import com.pftapp.application.account.UserId;
import com.pftapp.domain.onboarding.Answers;
import com.pftapp.domain.onboarding.GoalChoice;
import com.pftapp.domain.onboarding.OnboardingStep;
import com.pftapp.domain.onboarding.PlanTargets;
import com.pftapp.domain.onboarding.TargetsCalculator;

import java.time.Clock;
import java.time.LocalDate;

/** Calorie target, macros and goal date: a preview while choosing (PRF-02a) and the saved ones (PRF-00e). */
public class ShowTargets {

    private final UserAnswers userAnswers;
    private final CalorieAdjustments adjustments;
    private final Clock clock;
    private final TargetsCalculator calculator = new TargetsCalculator();

    public ShowTargets(UserAccounts accounts, AnswersStore store, CalorieAdjustments adjustments, Clock clock) {
        this.userAnswers = new UserAnswers(accounts, store);
        this.adjustments = adjustments;
        this.clock = clock;
    }

    /** PRF-02a: targets for a goal the user is still choosing, with accepted check-in changes (PROG-04e). Nothing is saved. */
    public PlanTargets preview(UserId userId, GoalChoice goal) {
        Answers current = userAnswers.load(userId);
        StepMissingException.requireStepsBefore(current, OnboardingStep.GOAL);
        LocalDate today = LocalDate.now(clock);
        Answers withGoal = current.withGoal(goal);
        userAnswers.refuseIfAny(userAnswers.questionnaire().errorsFor(withGoal, OnboardingStep.GOAL, today), withGoal);
        return calculator.calculate(withGoal, today, adjustments.acceptedKcalChange(userId));
    }

    /** PRF-00e, PRF-05b, PROG-04b: targets from the saved answers and accepted changes, from the plan date once complete. */
    public PlanTargets current(UserId userId) {
        Answers answers = userAnswers.load(userId);
        StepMissingException.requireStepsBefore(answers, OnboardingStep.TRAINING);
        return calculator.calculate(answers, answers.planDate().orElse(LocalDate.now(clock)),
                adjustments.acceptedKcalChange(userId));
    }
}
