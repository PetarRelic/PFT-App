package com.pftapp.adapters.rest.progress;

import com.pftapp.domain.progress.DayLog;
import com.pftapp.domain.progress.Sleep;

import java.time.LocalDate;
import java.util.OptionalDouble;
import java.util.OptionalInt;

/** A day's values; each is optional (LOG-1, SLP-01a). */
public record DayLogRequest(Double weightKg, Double waistCm, Integer steps, Double sleepHours, Integer sleepQuality) {

    DayLog toDomain(LocalDate date) {
        return new DayLog(date, optional(weightKg), optional(waistCm), optional(steps),
                new Sleep(optional(sleepHours), optional(sleepQuality)));
    }

    private static OptionalDouble optional(Double value) {
        return value == null ? OptionalDouble.empty() : OptionalDouble.of(value);
    }

    private static OptionalInt optional(Integer value) {
        return value == null ? OptionalInt.empty() : OptionalInt.of(value);
    }
}
