package com.pftapp.domain.food;

/** The targets of one day (SUG-2) and the CAL-4 floor, for suggestions and the day status. */
public record DayTarget(double kcal, double proteinG, double fatG, double carbsG, double floorKcal, boolean lowCarb) {
}
