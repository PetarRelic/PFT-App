package com.pftapp.adapters.openfoodfacts;

import com.pftapp.application.scan.ProductFacts;
import com.pftapp.domain.onboarding.Allergen;
import com.pftapp.domain.scan.LabelField;
import tools.jackson.databind.JsonNode;

import java.util.EnumMap;
import java.util.EnumSet;
import java.util.Map;
import java.util.Optional;
import java.util.OptionalDouble;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** BAR-3: the parts of an Open Food Facts product we keep. */
final class OpenFoodFactsProduct {

    private static final double KJ_PER_KCAL = 4.184;
    private static final Pattern GRAMS = Pattern.compile("^\\s*(\\d+(?:[.,]\\d+)?)\\s*g\\b", Pattern.CASE_INSENSITIVE);

    private static final Map<LabelField, String> NUTRIMENTS = Map.of(
            LabelField.PROTEIN, "proteins_100g",
            LabelField.FAT, "fat_100g",
            LabelField.SATURATED_FAT, "saturated-fat_100g",
            LabelField.CARBS, "carbohydrates_100g",
            LabelField.SUGARS, "sugars_100g",
            LabelField.FIBER, "fiber_100g",
            LabelField.SALT, "salt_100g");

    private static final Map<String, Allergen> ALLERGENS = Map.of(
            "en:milk", Allergen.LACTOSE,
            "en:gluten", Allergen.GLUTEN,
            "en:eggs", Allergen.EGGS,
            "en:nuts", Allergen.NUTS,
            "en:peanuts", Allergen.NUTS,
            "en:fish", Allergen.FISH,
            "en:crustaceans", Allergen.SHELLFISH,
            "en:molluscs", Allergen.SHELLFISH,
            "en:soybeans", Allergen.SOY,
            "en:sesame-seeds", Allergen.SESAME);

    private OpenFoodFactsProduct() {
    }

    static ProductFacts facts(JsonNode product) {
        return new ProductFacts(name(product), values(product.path("nutriments")), serving(product), allergens(product));
    }

    /** The Serbian name if there is one, else the main name, with the first brand. */
    private static String name(JsonNode product) {
        String name = text(product, "product_name_sr").or(() -> text(product, "product_name")).orElse("");
        Optional<String> brand = text(product, "brands").map(brands -> brands.split(",")[0].strip());
        if (name.isEmpty()) {
            return brand.orElse("");
        }
        return brand.map(found -> name + " (" + found + ")").orElse(name);
    }

    private static Map<LabelField, Double> values(JsonNode nutriments) {
        Map<LabelField, Double> values = new EnumMap<>(LabelField.class);
        kcal(nutriments).ifPresent(kcal -> values.put(LabelField.KCAL, kcal));
        NUTRIMENTS.forEach((field, name) -> number(nutriments, name).ifPresent(value -> values.put(field, value)));
        return values;
    }

    private static Optional<Double> kcal(JsonNode nutriments) {
        return number(nutriments, "energy-kcal_100g")
                .or(() -> number(nutriments, "energy-kj_100g").map(kj -> (double) Math.round(kj / KJ_PER_KCAL)));
    }

    private static OptionalDouble serving(JsonNode product) {
        Optional<String> size = text(product, "serving_size");
        if (size.isEmpty()) {
            return OptionalDouble.empty();
        }
        Matcher grams = GRAMS.matcher(size.get());
        return grams.find() ? OptionalDouble.of(Double.parseDouble(grams.group(1).replace(',', '.'))) : OptionalDouble.empty();
    }

    private static Set<Allergen> allergens(JsonNode product) {
        Set<Allergen> allergens = EnumSet.noneOf(Allergen.class);
        product.path("allergens_tags").forEach(tag -> {
            Allergen allergen = ALLERGENS.get(tag.asString());
            if (allergen != null) {
                allergens.add(allergen);
            }
        });
        return allergens;
    }

    private static Optional<String> text(JsonNode node, String field) {
        JsonNode value = node.path(field);
        return value.isString() && !value.asString().isBlank() ? Optional.of(value.asString().strip()) : Optional.empty();
    }

    /** OFF sends numbers or numbers in strings. */
    private static Optional<Double> number(JsonNode node, String field) {
        JsonNode value = node.path(field);
        if (value.isNumber()) {
            return Optional.of(value.asDouble());
        }
        if (value.isString()) {
            try {
                return Optional.of(Double.parseDouble(value.asString().strip().replace(',', '.')));
            } catch (NumberFormatException e) {
                return Optional.empty();
            }
        }
        return Optional.empty();
    }
}
