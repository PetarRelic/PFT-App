package com.pftapp.adapters.rest.profile;

import com.pftapp.adapters.rest.RequiredFields;
import com.pftapp.application.onboarding.HealthAnswer;
import com.pftapp.domain.onboarding.HealthChoice;
import com.pftapp.domain.profile.HealthCondition;

import java.util.Set;
import java.util.TreeSet;

public record HealthDto(Set<HealthCondition> conditions, Integer acceptedDisclaimerVersion) {

    static HealthDto from(HealthChoice health) {
        return new HealthDto(new TreeSet<>(health.conditions()), health.disclaimerVersion());
    }

    HealthAnswer toAnswer() {
        new RequiredFields()
                .check(conditions, "conditions")
                .check(acceptedDisclaimerVersion, "acceptedDisclaimerVersion")
                .throwIfMissing();
        return new HealthAnswer(conditions, acceptedDisclaimerVersion);
    }
}
