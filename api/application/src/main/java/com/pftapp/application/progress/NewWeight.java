package com.pftapp.application.progress;

/** CHK-7: the profile weight was moved to this week average, giving this calorie target. */
public record NewWeight(double weightKg, int targetKcal) {
}
