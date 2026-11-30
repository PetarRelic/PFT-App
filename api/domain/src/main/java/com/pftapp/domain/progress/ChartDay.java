package com.pftapp.domain.progress;

import java.util.OptionalDouble;

/** A logged day on the chart, with the 7-day average on days with a weight (PROG-02a, PROG-02b). */
public record ChartDay(DayLog log, OptionalDouble averageKg) {
}
