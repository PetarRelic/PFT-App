package com.pftapp.domain.onboarding;

import com.pftapp.domain.calories.Pace;

import java.util.Objects;

/** Step 2 (PRF-02). The goal weight is required (PRF-02e). */
public record GoalChoice(double goalWeightKg, Pace pace) {

    public GoalChoice {
        Objects.requireNonNull(pace, "pace");
    }
}
