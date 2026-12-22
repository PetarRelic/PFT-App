package com.pftapp.application.account;

import com.pftapp.domain.onboarding.OnboardingStep;

import java.util.List;
import java.util.OptionalInt;

public record AccountView(
        String email,
        OnboardingStep nextStep,
        boolean complete,
        OptionalInt acceptedDisclaimerVersion,
        int currentDisclaimerVersion,
        List<Entitlement> entitlements) {
}
