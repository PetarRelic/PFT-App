package com.pftapp.application.onboarding;

import com.pftapp.domain.profile.HealthCondition;

import java.util.Set;

/** Step 5 as the user sends it; the server adds the time of acceptance (PRF-06b). */
public record HealthAnswer(Set<HealthCondition> conditions, int acceptedDisclaimerVersion) {

    public HealthAnswer {
        conditions = Set.copyOf(conditions);
    }
}
