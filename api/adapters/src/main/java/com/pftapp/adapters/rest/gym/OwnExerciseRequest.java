package com.pftapp.adapters.rest.gym;

import com.pftapp.adapters.rest.RequiredFields;

public record OwnExerciseRequest(String name, Boolean bodyweight) {

    void checkRequired() {
        new RequiredFields().check(name, "name").check(bodyweight, "bodyweight").throwIfMissing();
    }
}
