package com.pftapp.adapters.rest.gym;

import com.pftapp.adapters.rest.RequiredFields;

import java.time.DayOfWeek;
import java.util.List;

public record ScheduleRequest(List<DayOfWeek> trainingDays) {

    List<DayOfWeek> days() {
        new RequiredFields().check(trainingDays, "trainingDays").throwIfMissing();
        return trainingDays;
    }
}
