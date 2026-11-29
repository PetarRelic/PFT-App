package com.pftapp.domain.onboarding;

import com.pftapp.domain.profile.Experience;

import java.util.Objects;
import java.util.Set;

/** Step 3 (PRF-03). */
public record TrainingChoice(int daysPerWeek, int sessionMinutes, Experience experience, Set<Equipment> equipment) {

    public TrainingChoice {
        Objects.requireNonNull(experience, "experience");
        equipment = Set.copyOf(equipment);
    }
}
