package com.pftapp.application.gym;

import com.pftapp.domain.gym.SessionType;

import java.util.List;

public record SessionView(SessionType type, List<ExerciseView> exercises) {

    public SessionView {
        exercises = List.copyOf(exercises);
    }
}
