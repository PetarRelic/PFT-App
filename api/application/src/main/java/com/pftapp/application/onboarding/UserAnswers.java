package com.pftapp.application.onboarding;

import com.pftapp.application.account.AccountNotFoundException;
import com.pftapp.application.account.UserAccounts;
import com.pftapp.application.account.UserId;
import com.pftapp.domain.onboarding.Answers;
import com.pftapp.domain.onboarding.Questionnaire;
import com.pftapp.domain.profile.ValidationError;
import com.pftapp.domain.profile.ValidationErrorCode;

import java.util.List;
import java.util.OptionalDouble;

/** Shared by the questionnaire use cases: loads answers of an existing account and refuses broken rules. */
final class UserAnswers {

    private final UserAccounts accounts;
    private final AnswersStore store;
    private final Questionnaire questionnaire = new Questionnaire();

    UserAnswers(UserAccounts accounts, AnswersStore store) {
        this.accounts = accounts;
        this.store = store;
    }

    Answers load(UserId userId) {
        accounts.findById(userId).orElseThrow(AccountNotFoundException::new);
        return store.load(userId);
    }

    void save(UserId userId, Answers answers) {
        store.save(userId, answers);
    }

    Questionnaire questionnaire() {
        return questionnaire;
    }

    void refuseIfAny(List<ValidationError> errors, Answers answers) {
        if (errors.isEmpty()) {
            return;
        }
        boolean goalTooLow = errors.stream().anyMatch(error -> error.code() == ValidationErrorCode.GOAL_TOO_LOW);
        OptionalDouble lowestGoal = goalTooLow
                ? OptionalDouble.of(questionnaire.lowestGoalWeightKg(answers.body().orElseThrow()))
                : OptionalDouble.empty();
        throw new RuleViolationException(errors, lowestGoal);
    }
}
