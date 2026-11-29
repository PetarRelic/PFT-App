package com.pftapp.domain.macros;

public enum MacroFlag {
    /** Carbs stay under 50 g even with protein at 1.6 g/kg (MAC-5). */
    LOW_CARB,
    /** A meal slot gets under 25 g protein (MAC-6). */
    LOW_PROTEIN_MEAL,
    /** The low-carb training-day shift would push rest days below the floor, so it is not applied (MAC-10). */
    SHIFT_LIMITED
}
