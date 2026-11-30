package com.pftapp.application.gym;

import java.util.UUID;

/** An exercise the user added because the catalogue does not have it (GYM-07c). */
public record OwnExercise(UUID id, String name, boolean bodyweight) {

    static final String ID_PREFIX = "own:";

    public String exerciseId() {
        return ID_PREFIX + id;
    }
}
