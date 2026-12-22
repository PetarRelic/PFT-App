package com.pftapp.adapters.anthropic;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.pftapp.domain.food.FoodCategory;
import com.pftapp.domain.food.MyFoodNutrients;
import com.pftapp.domain.foodlog.AmountSource;
import com.pftapp.domain.foodlog.EstimatedFood;
import com.pftapp.domain.onboarding.Allergen;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.json.JsonMapper;

import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.OptionalDouble;
import java.util.Set;
import java.util.TreeMap;

/** The JSON Claude answers with, and the schema that holds it to that (structured outputs). */
record MealAnswer(List<Row> foods) {

    private static final JsonMapper JSON = JsonMapper.builder()
            .enable(DeserializationFeature.FAIL_ON_MISSING_CREATOR_PROPERTIES)
            .enable(DeserializationFeature.FAIL_ON_NULL_CREATOR_PROPERTIES)
            .build();

    /** Keys are sorted, so the same schema always gives the same prompt version. */
    static final Map<String, Object> SCHEMA = object(Map.of("foods", new TreeMap<>(Map.of("type", "array", "items", rowSchema()))));

    record Row(String name, double grams, @JsonProperty("amount_source") AmountSource amountSource, double kcal,
               @JsonProperty("protein_g") double proteinG, @JsonProperty("fat_g") double fatG,
               @JsonProperty("carbs_g") double carbsG, @JsonProperty("fiber_g") double fiberG, FoodCategory group,
               Set<Allergen> allergens) {

        EstimatedFood toFood() {
            MyFoodNutrients per100g = new MyFoodNutrients(kcal, proteinG, fatG, carbsG, OptionalDouble.of(fiberG),
                    OptionalDouble.empty(), OptionalDouble.empty(), OptionalDouble.empty());
            return new EstimatedFood(name.strip(), grams, amountSource, per100g, group, allergens);
        }
    }

    /** @throws tools.jackson.core.JacksonException when the text is not in the agreed format */
    static List<EstimatedFood> foods(String json) {
        return JSON.readValue(json, MealAnswer.class).foods().stream().map(Row::toFood).toList();
    }

    private static Map<String, Object> rowSchema() {
        Map<String, Object> number = Map.of("type", "number");
        return object(Map.of(
                "name", Map.of("type", "string"),
                "grams", number,
                "amount_source", oneOf(AmountSource.values()),
                "kcal", number,
                "protein_g", number,
                "fat_g", number,
                "carbs_g", number,
                "fiber_g", number,
                "group", oneOf(FoodCategory.values()),
                "allergens", new TreeMap<>(Map.of("type", "array", "items", oneOf(Allergen.values())))));
    }

    private static Map<String, Object> object(Map<String, Object> properties) {
        Map<String, Object> sorted = new TreeMap<>(properties);
        return new TreeMap<>(Map.of("type", "object", "properties", sorted, "required", List.copyOf(sorted.keySet()),
                "additionalProperties", false));
    }

    private static Map<String, Object> oneOf(Enum<?>[] values) {
        return new TreeMap<>(Map.of("type", "string", "enum", Arrays.stream(values).map(Enum::name).toList()));
    }
}
