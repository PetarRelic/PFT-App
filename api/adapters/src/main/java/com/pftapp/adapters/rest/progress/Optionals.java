package com.pftapp.adapters.rest.progress;

import java.util.OptionalDouble;
import java.util.OptionalInt;

/** Empty optionals become missing JSON fields. */
final class Optionals {

    private Optionals() {
    }

    static Double orNull(OptionalDouble value) {
        return value.isPresent() ? value.getAsDouble() : null;
    }

    static Integer orNull(OptionalInt value) {
        return value.isPresent() ? value.getAsInt() : null;
    }
}
