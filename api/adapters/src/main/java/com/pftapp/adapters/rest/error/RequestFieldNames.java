package com.pftapp.adapters.rest.error;

import com.pftapp.domain.profile.ProfileField;
import com.pftapp.domain.progress.LogField;

/** The request field each rule field belongs to; age comes from birthDate. */
final class RequestFieldNames {

    private RequestFieldNames() {
    }

    static String of(ProfileField field) {
        return switch (field) {
            case AGE -> "birthDate";
            case HEIGHT_CM -> "heightCm";
            case WEIGHT_KG -> "weightKg";
            case DAYS_PER_WEEK -> "daysPerWeek";
            case SESSION_MINUTES -> "sessionMinutes";
            case GOAL_WEIGHT_KG -> "goalWeightKg";
            case MEALS_PER_DAY -> "mealsPerDay";
        };
    }

    static String of(LogField field) {
        return switch (field) {
            case WEIGHT -> "weightKg";
            case WAIST -> "waistCm";
            case STEPS -> "steps";
            case SLEEP_HOURS -> "sleepHours";
            case SLEEP_QUALITY -> "sleepQuality";
        };
    }
}
