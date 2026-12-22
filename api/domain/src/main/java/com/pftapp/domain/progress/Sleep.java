package com.pftapp.domain.progress;

import com.pftapp.domain.Rounding;

import java.util.OptionalDouble;
import java.util.OptionalInt;

/** The night before a day: hours slept and quality from 1 (very bad) to 5 (very good), each optional (SLP-01a). */
public record Sleep(OptionalDouble hours, OptionalInt quality) {

    public static final Sleep NOT_LOGGED = new Sleep(OptionalDouble.empty(), OptionalInt.empty());

    public static Sleep of(double hours, int quality) {
        return new Sleep(OptionalDouble.of(hours), OptionalInt.of(quality));
    }

    public boolean isLogged() {
        return hours.isPresent() || quality.isPresent();
    }

    /** SLP-01c: hours are kept to the nearest quarter. */
    Sleep rounded() {
        return hours.isPresent() ? new Sleep(OptionalDouble.of(Rounding.toQuarters(hours.getAsDouble())), quality) : this;
    }

    /** LOG-6: the values the change has, and this night's others. */
    Sleep changedBy(Sleep change) {
        return new Sleep(change.hours.isPresent() ? change.hours : hours, change.quality.isPresent() ? change.quality : quality);
    }
}
