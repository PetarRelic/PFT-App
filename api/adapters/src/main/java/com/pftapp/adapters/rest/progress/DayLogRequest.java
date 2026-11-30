package com.pftapp.adapters.rest.progress;

import com.pftapp.domain.progress.DayLog;

import java.time.LocalDate;
import java.util.OptionalDouble;
import java.util.OptionalInt;

/** A day's values; each is optional (LOG-1). */
public record DayLogRequest(Double weightKg, Double waistCm, Integer steps) {

    DayLog toDomain(LocalDate date) {
        return new DayLog(date, optional(weightKg), optional(waistCm), steps == null ? OptionalInt.empty() : OptionalInt.of(steps));
    }

    private static OptionalDouble optional(Double value) {
        return value == null ? OptionalDouble.empty() : OptionalDouble.of(value);
    }
}
