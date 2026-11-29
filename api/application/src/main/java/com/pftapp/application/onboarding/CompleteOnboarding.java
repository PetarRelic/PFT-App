package com.pftapp.application.onboarding;

import com.pftapp.application.account.UserAccounts;
import com.pftapp.application.account.UserId;
import com.pftapp.domain.onboarding.Answers;
import com.pftapp.domain.onboarding.OnboardingStep;
import com.pftapp.domain.onboarding.PlanTargets;
import com.pftapp.domain.onboarding.TargetsCalculator;

import java.time.Clock;
import java.time.LocalDate;

/** PRF-00f: Create my plan. Every step must be answered and valid; the plan date is set to today. */
public class CompleteOnboarding {

    private final UserAnswers userAnswers;
    private final Clock clock;
    private final TargetsCalculator calculator = new TargetsCalculator();

    public CompleteOnboarding(UserAccounts accounts, AnswersStore store, Clock clock) {
        this.userAnswers = new UserAnswers(accounts, store);
        this.clock = clock;
    }

    public PlanTargets complete(UserId userId) {
        Answers answers = userAnswers.load(userId);
        StepMissingException.requireStepsBefore(answers, OnboardingStep.SUMMARY);
        LocalDate today = LocalDate.now(clock);
        userAnswers.refuseIfAny(userAnswers.questionnaire().allErrors(answers, today), answers);

        Answers completed = answers.isComplete() ? answers : answers.completedOn(today);
        userAnswers.save(userId, completed);
        return calculator.calculate(completed, completed.planDate().orElseThrow());
    }
}
