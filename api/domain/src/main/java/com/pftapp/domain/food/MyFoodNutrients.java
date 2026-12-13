package com.pftapp.domain.food;

import java.util.OptionalDouble;

/** UFD-1: a my food's values per 100 g. Fiber, sugars, saturated fat and salt may be unknown. */
public record MyFoodNutrients(double kcal, double proteinG, double fatG, double carbsG, OptionalDouble fiberG,
                              OptionalDouble sugarsG, OptionalDouble saturatedFatG, OptionalDouble saltG) {

    /** UFD-2a: the same check as the catalogue's (FOOD-4); unknown fiber counts as 0. */
    public boolean energyAddsUp() {
        return KcalCheck.passes(main());
    }

    /** The values the rest of the app counts with. */
    public Nutrients main() {
        return new Nutrients(kcal, proteinG, fatG, carbsG, fiberG.orElse(0));
    }
}
