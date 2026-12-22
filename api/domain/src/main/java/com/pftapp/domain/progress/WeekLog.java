package com.pftapp.domain.progress;

import java.util.OptionalDouble;
import java.util.OptionalInt;

/** What one week's logs add up to (PROG-03b, PROG-03f, CHK-1, CHK-4, SLP-02c). */
public record WeekLog(WeekWeights weights, OptionalDouble latestWaistCm, OptionalInt stepsAverage, int stepDays,
                      WeekSleep sleep) {
}
