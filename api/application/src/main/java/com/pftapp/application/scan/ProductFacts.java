package com.pftapp.application.scan;

import com.pftapp.domain.onboarding.Allergen;
import com.pftapp.domain.scan.LabelField;

import java.util.EnumSet;
import java.util.Map;
import java.util.OptionalDouble;
import java.util.Set;

/** BAR-3: what we keep of an Open Food Facts product: name, per-100 g values, serving and allergens. */
public record ProductFacts(String name, Map<LabelField, Double> per100g, OptionalDouble servingG, Set<Allergen> allergens) {

    private static final Set<LabelField> REQUIRED = EnumSet.of(LabelField.KCAL, LabelField.PROTEIN, LabelField.FAT,
            LabelField.CARBS);

    public ProductFacts {
        per100g = Map.copyOf(per100g);
        allergens = Set.copyOf(allergens);
    }

    /** BAR-3: kcal, protein, fat or carbs that OFF does not have; a label scan fills them. */
    public Set<LabelField> missing() {
        Set<LabelField> missing = EnumSet.noneOf(LabelField.class);
        REQUIRED.stream().filter(field -> !per100g.containsKey(field)).forEach(missing::add);
        return missing;
    }
}
