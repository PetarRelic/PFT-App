package com.pftapp.application.onboarding;

import com.pftapp.application.account.UserAccounts;
import com.pftapp.application.account.UserId;
import com.pftapp.domain.onboarding.Answers;
import com.pftapp.domain.onboarding.OnboardingStep;
import com.pftapp.domain.onboarding.PlanTargets;
import com.pftapp.domain.onboarding.TargetsCalculator;

import java.time.Clock;
import java.time.LocalDate;

/** PRF-00f: Create my plan. Every step must be answered and valid; the plan date is set to today, with the weight as the first entry (LOG-3). */
public class CompleteOnboarding {

    private final UserAnswers userAnswers;
    private final WeightListener weightListener;
    private final Clock clock;
    private final TargetsCalculator calculator = new TargetsCalculator();

    public CompleteOnboarding(UserAccounts accounts, AnswersStore store, WeightListener weightListener, Clock clock) {
        this.userAnswers = new UserAnswers(accounts, store);
        this.weightListener = weightListener;
        this.clock = clock;
    }

    public PlanTargets complete(UserId userId) {
        Answers answers = userAnswers.load(userId);
        StepMissingException.requireStepsBefore(answers, OnboardingStep.SUMMARY);
        LocalDate today = LocalDate.now(clock);
        userAnswers.refuseIfAny(userAnswers.questionnaire().allErrors(answers, today), answers);

        if (answers.isComplete()) {
            return calculator.calculate(answers, answers.planDate().orElseThrow());
        }
        Answers completed = answers.completedOn(today);
        userAnswers.save(userId, completed);
        weightListener.weightSaved(userId, today, completed.body().orElseThrow().weightKg());
        return calculator.calculate(completed, completed.planDate().orElseThrow());
    }
}
