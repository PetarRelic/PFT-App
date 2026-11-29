package com.pftapp.domain.onboarding;

import com.pftapp.domain.profile.HealthCondition;

import java.time.Instant;
import java.util.Objects;
import java.util.Set;

/** Step 5 (PRF-06): health conditions and the disclaimer version accepted at a moment. */
public record HealthChoice(Set<HealthCondition> conditions, int disclaimerVersion, Instant acceptedAt) {

    public HealthChoice {
        Objects.requireNonNull(acceptedAt, "acceptedAt");
        conditions = Set.copyOf(conditions);
    }

    public boolean acceptsCurrentDisclaimer() {
        return disclaimerVersion == Disclaimer.CURRENT_VERSION;
    }
}
