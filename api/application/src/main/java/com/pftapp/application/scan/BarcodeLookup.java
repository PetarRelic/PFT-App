package com.pftapp.application.scan;

import com.pftapp.domain.food.MyFood;

/** BAR-2: one of my foods, a product from Open Food Facts, or nothing. */
public sealed interface BarcodeLookup {

    record Mine(MyFood food) implements BarcodeLookup {
    }

    record FromOpenFoodFacts(ProductFacts product) implements BarcodeLookup {
    }

    record NotFound() implements BarcodeLookup {
    }
}
