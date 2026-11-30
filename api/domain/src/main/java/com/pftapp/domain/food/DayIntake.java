package com.pftapp.domain.food;

import java.util.Optional;
import java.util.OptionalInt;

/** DAY-2: the day's totals, rounded, and its status. An empty day has no status. */
public record DayIntake(int kcal, int proteinG, int fatG, int carbsG, Optional<IntakeStatus> status, int kcalLeft,
                        int kcalOver, OptionalInt proteinMissingG) {
}
