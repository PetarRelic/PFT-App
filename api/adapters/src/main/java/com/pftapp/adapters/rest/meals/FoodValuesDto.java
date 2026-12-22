package com.pftapp.adapters.rest.meals;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.pftapp.adapters.rest.RequiredFields;
import com.pftapp.domain.food.MyFoodNutrients;
import com.pftapp.domain.scan.LabelField;

import java.util.EnumMap;
import java.util.Map;
import java.util.OptionalDouble;

/** Values per 100 g (contract schemas LabelValues and MyFoodValues). A missing field is unknown. */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record FoodValuesDto(Double kcal, Double proteinG, Double fatG, Double saturatedFatG, Double carbsG,
                            Double sugarsG, Double fiberG, Double saltG) {

    /** The JSON name of each label field, as in the request fields of a my food. */
    public static String fieldName(LabelField field) {
        return switch (field) {
            case KCAL -> "kcal";
            case PROTEIN -> "proteinG";
            case FAT -> "fatG";
            case SATURATED_FAT -> "saturatedFatG";
            case CARBS -> "carbsG";
            case SUGARS -> "sugarsG";
            case FIBER -> "fiberG";
            case SALT -> "saltG";
        };
    }

    public static FoodValuesDto from(Map<LabelField, Double> values) {
        Map<LabelField, Double> all = values.isEmpty() ? Map.of() : new EnumMap<>(values);
        return new FoodValuesDto(all.get(LabelField.KCAL), all.get(LabelField.PROTEIN), all.get(LabelField.FAT),
                all.get(LabelField.SATURATED_FAT), all.get(LabelField.CARBS), all.get(LabelField.SUGARS),
                all.get(LabelField.FIBER), all.get(LabelField.SALT));
    }

    public static FoodValuesDto from(MyFoodNutrients values) {
        return new FoodValuesDto(values.kcal(), values.proteinG(), values.fatG(), orNull(values.saturatedFatG()),
                values.carbsG(), orNull(values.sugarsG()), orNull(values.fiberG()), orNull(values.saltG()));
    }

    /** UFD-1: kcal, protein, fat and carbs are required. */
    public MyFoodNutrients toMyFoodNutrients() {
        new RequiredFields()
                .check(kcal, "kcal")
                .check(proteinG, "proteinG")
                .check(fatG, "fatG")
                .check(carbsG, "carbsG")
                .throwIfMissing();
        return new MyFoodNutrients(kcal, proteinG, fatG, carbsG, optional(fiberG), optional(sugarsG),
                optional(saturatedFatG), optional(saltG));
    }

    static Double orNull(OptionalDouble value) {
        return value.isPresent() ? value.getAsDouble() : null;
    }

    private static OptionalDouble optional(Double value) {
        return value == null ? OptionalDouble.empty() : OptionalDouble.of(value);
    }
}
