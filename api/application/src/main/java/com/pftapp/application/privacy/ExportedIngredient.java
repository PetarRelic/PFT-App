package com.pftapp.application.privacy;

import java.util.Optional;

/** PRIV-01c: an ingredient of an own meal, named when the food is still in the catalogue or my foods. */
public record ExportedIngredient(String foodId, Optional<String> nameSr, Optional<String> nameEn, double grams) {
}
