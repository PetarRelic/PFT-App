package com.pftapp.domain.macros;

import java.util.EnumSet;
import java.util.Set;

/** Result of MAC-1 to MAC-10. With the balanced style, training and rest days are the same. */
public record MacroPlan(
        double referenceWeightKg,
        DayMacros trainingDay,
        DayMacros restDay,
        MealGuide perMeal,
        int fiberG,
        int waterMl,
        Set<MacroFlag> flags) {

    public MacroPlan {
        flags = flags.isEmpty() ? Set.of() : Set.copyOf(EnumSet.copyOf(flags));
    }
}
