package com.pftapp.adapters.rest.profile;

import com.pftapp.domain.onboarding.OnboardingStep;

public record OnboardingProgressResponse(OnboardingStep nextStep, boolean complete) {
}
