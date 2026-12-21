package com.pftapp.domain.food;

/** DIN-6: a protein top-up food in grams, with its nutrients. */
public record TopUp(Food food, double grams, Nutrients nutrients) {
}
