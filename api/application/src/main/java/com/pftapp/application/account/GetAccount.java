package com.pftapp.application.account;

import com.pftapp.application.onboarding.AnswersStore;
import com.pftapp.domain.onboarding.Answers;
import com.pftapp.domain.onboarding.Disclaimer;
import com.pftapp.domain.onboarding.Questionnaire;

import java.time.Clock;
import java.time.LocalDate;
import java.util.OptionalInt;

/** The caller's account and questionnaire progress (PRF-00a, PRF-00c, PRF-06d) with the paid features (ENT-1). */
public class GetAccount {

    private final UserAccounts accounts;
    private final AnswersStore answersStore;
    private final Entitlements entitlements;
    private final Clock clock;
    private final Questionnaire questionnaire = new Questionnaire();

    public GetAccount(UserAccounts accounts, AnswersStore answersStore, Entitlements entitlements, Clock clock) {
        this.accounts = accounts;
        this.answersStore = answersStore;
        this.entitlements = entitlements;
        this.clock = clock;
    }

    public AccountView get(UserId id) {
        UserAccount account = accounts.findById(id).orElseThrow(AccountNotFoundException::new);
        Answers answers = answersStore.load(id);
        OptionalInt accepted = answers.health()
                .map(health -> OptionalInt.of(health.disclaimerVersion()))
                .orElse(OptionalInt.empty());
        return new AccountView(
                account.email().value(),
                questionnaire.nextStep(answers, LocalDate.now(clock)),
                answers.isComplete(),
                accepted,
                Disclaimer.CURRENT_VERSION,
                entitlements.of(id).stream().map(GrantedEntitlement::entitlement).toList());
    }
}
