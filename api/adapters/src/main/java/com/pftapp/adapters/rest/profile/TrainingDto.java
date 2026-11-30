package com.pftapp.adapters.rest.profile;

import com.pftapp.adapters.rest.RequiredFields;
import com.pftapp.domain.onboarding.Equipment;
import com.pftapp.domain.onboarding.TrainingChoice;
import com.pftapp.domain.profile.Experience;

import java.util.Set;
import java.util.TreeSet;

public record TrainingDto(Integer daysPerWeek, Integer sessionMinutes, Experience experience, Set<Equipment> equipment) {

    public static TrainingDto from(TrainingChoice training) {
        return new TrainingDto(training.daysPerWeek(), training.sessionMinutes(), training.experience(),
                new TreeSet<>(training.equipment()));
    }

    TrainingChoice toDomain() {
        new RequiredFields()
                .check(daysPerWeek, "daysPerWeek")
                .check(sessionMinutes, "sessionMinutes")
                .check(experience, "experience")
                .check(equipment, "equipment")
                .throwIfMissing();
        return new TrainingChoice(daysPerWeek, sessionMinutes, experience, equipment);
    }
}
