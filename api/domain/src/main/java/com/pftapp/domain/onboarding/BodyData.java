package com.pftapp.domain.onboarding;

import com.pftapp.domain.profile.ActivityLevel;
import com.pftapp.domain.profile.Sex;

import java.time.LocalDate;
import java.time.Period;
import java.util.Objects;

/** Step 1 (PRF-01). */
public record BodyData(Sex sex, LocalDate birthDate, double heightCm, double weightKg, ActivityLevel activityLevel) {

    public BodyData {
        Objects.requireNonNull(sex, "sex");
        Objects.requireNonNull(birthDate, "birthDate");
        Objects.requireNonNull(activityLevel, "activityLevel");
    }

    /** PRF-01a: age in whole years on the given day. */
    public int ageOn(LocalDate day) {
        return Period.between(birthDate, day).getYears();
    }
}
