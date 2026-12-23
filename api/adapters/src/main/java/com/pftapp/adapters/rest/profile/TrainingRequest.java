package com.pftapp.adapters.rest.profile;

import com.pftapp.domain.onboarding.Equipment;
import com.pftapp.domain.onboarding.TrainingChoice;
import com.pftapp.domain.profile.Experience;

import java.time.DayOfWeek;
import java.util.List;
import java.util.Optional;
import java.util.Set;

/** The training answers and, when the user chose them too, the weekdays (ORG-12b). */
public record TrainingRequest(Integer daysPerWeek, Integer sessionMinutes, Experience experience, Set<Equipment> equipment,
                              List<DayOfWeek> trainingDays) {

    TrainingChoice training() {
        return new TrainingDto(daysPerWeek, sessionMinutes, experience, equipment).toDomain();
    }

    Optional<List<DayOfWeek>> weekdays() {
        return Optional.ofNullable(trainingDays);
    }
}
