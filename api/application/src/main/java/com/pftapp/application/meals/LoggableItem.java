package com.pftapp.application.meals;

import com.pftapp.domain.food.Nutrients;
import com.pftapp.domain.onboarding.Allergen;

import java.util.Set;

/** A recipe, my meal or food that can be added to a day, with nutrients per serving or per gram. */
record LoggableItem(String nameSr, String nameEn, Nutrients perUnit, Set<Allergen> allergens) {
}
