package com.pftapp.adapters.rest.gym;

import com.pftapp.application.gym.SessionView;
import com.pftapp.domain.gym.SessionType;

import java.util.List;

public record PlannedSessionResponse(SessionType type, List<PlannedExerciseResponse> exercises) {

    static PlannedSessionResponse from(SessionView session) {
        return new PlannedSessionResponse(session.type(), session.exercises().stream().map(PlannedExerciseResponse::from).toList());
    }
}
