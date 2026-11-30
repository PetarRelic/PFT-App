package com.pftapp.domain.progress;

import java.util.List;

/**
 * The result of a weekly check-in: the two weekly rates in % of body weight (empty without enough data), the weigh-ins
 * still missing, and the suggested calorie and step changes (zero when nothing is suggested).
 */
public record CheckIn(CheckInResult result, List<Double> ratesPercent, int weighInsNeeded, int kcalChange, int stepChange) {

    public CheckIn {
        ratesPercent = List.copyOf(ratesPercent);
    }

    public boolean suggestsChange() {
        return kcalChange != 0 || stepChange != 0;
    }
}
