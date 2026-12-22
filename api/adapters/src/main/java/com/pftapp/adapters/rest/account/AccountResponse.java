package com.pftapp.adapters.rest.account;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.pftapp.adapters.rest.profile.OnboardingProgressResponse;
import com.pftapp.application.account.AccountView;
import com.pftapp.application.account.Entitlement;

import java.util.List;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record AccountResponse(
        String email,
        OnboardingProgressResponse onboarding,
        Integer acceptedDisclaimerVersion,
        int currentDisclaimerVersion,
        List<Entitlement> entitlements) {

    static AccountResponse from(AccountView view) {
        return new AccountResponse(
                view.email(),
                new OnboardingProgressResponse(view.nextStep(), view.complete()),
                view.acceptedDisclaimerVersion().isPresent() ? view.acceptedDisclaimerVersion().getAsInt() : null,
                view.currentDisclaimerVersion(),
                view.entitlements());
    }
}
