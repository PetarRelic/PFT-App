package com.pftapp.adapters.rest.progress;

import com.pftapp.adapters.rest.RequiredFields;

import java.time.LocalDate;

public record CheckInAnswerRequest(LocalDate weekStart, Boolean accept) {

    void checkRequired() {
        new RequiredFields().check(weekStart, "weekStart").check(accept, "accept").throwIfMissing();
    }
}
