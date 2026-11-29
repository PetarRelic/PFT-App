package com.pftapp.domain.calories;

public enum CalorieFlag {
    /** The pace asked for more than 25% of TDEE (CAL-3). */
    PACE_CAPPED,
    /** The target was raised to the safety floor (CAL-4). */
    FLOOR_APPLIED
}
