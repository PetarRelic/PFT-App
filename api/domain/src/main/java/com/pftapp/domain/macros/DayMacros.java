package com.pftapp.domain.macros;

/** Rounded targets for one day: kcal to the nearest 10, grams half away from zero. */
public record DayMacros(int kcal, int proteinG, int fatG, int carbsG) {
}
