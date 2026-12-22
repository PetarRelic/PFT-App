package com.pftapp.domain.progress;

import com.pftapp.domain.Rounding;

import java.util.List;
import java.util.OptionalDouble;

/** One week's sleep: each average over the days that have the value, to 0.1, and the days with either (SLP-02c). */
public record WeekSleep(OptionalDouble averageHours, OptionalDouble averageQuality, int nights) {

    static WeekSleep of(List<DayLog> days) {
        List<Sleep> logged = days.stream().map(DayLog::sleep).filter(Sleep::isLogged).toList();
        return new WeekSleep(
                toTenths(logged.stream().flatMapToDouble(sleep -> sleep.hours().stream()).average()),
                toTenths(logged.stream().flatMapToInt(sleep -> sleep.quality().stream()).average()),
                logged.size());
    }

    private static OptionalDouble toTenths(OptionalDouble value) {
        return value.isPresent() ? OptionalDouble.of(Rounding.toTenths(value.getAsDouble())) : value;
    }
}
