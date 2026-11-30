package com.pftapp.adapters.persistence.meals;

import com.pftapp.application.meals.EntryKind;
import com.pftapp.application.meals.IngredientRequest;
import com.pftapp.application.meals.TemplateEntry;
import com.pftapp.domain.food.MealType;
import com.pftapp.domain.food.Nutrients;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

import java.util.List;

/** The JSON columns of my_meal (ingredients) and meal_template (entries) (DAT-9). */
final class MealsJson {

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private record IngredientRow(String foodId, double grams) {
    }

    private record TemplateRow(MealType mealType, EntryKind kind, String refId, String nameSr, String nameEn,
                               double amount, double kcal, double proteinG, double fatG, double carbsG, double fiberG,
                               boolean allergenWarning) {
    }

    private static final TypeReference<List<IngredientRow>> INGREDIENTS = new TypeReference<>() {
    };
    private static final TypeReference<List<TemplateRow>> TEMPLATE = new TypeReference<>() {
    };

    private MealsJson() {
    }

    static String writeIngredients(List<IngredientRequest> ingredients) {
        return JSON.writeValueAsString(ingredients.stream()
                .map(ingredient -> new IngredientRow(ingredient.foodId(), ingredient.grams()))
                .toList());
    }

    static List<IngredientRequest> readIngredients(String json) {
        return JSON.readValue(json, INGREDIENTS).stream()
                .map(row -> new IngredientRequest(row.foodId(), row.grams()))
                .toList();
    }

    static String writeTemplate(List<TemplateEntry> entries) {
        return JSON.writeValueAsString(entries.stream().map(entry -> {
            Nutrients n = entry.nutrients();
            return new TemplateRow(entry.mealType(), entry.kind(), entry.refId(), entry.nameSr(), entry.nameEn(),
                    entry.amount(), n.kcal(), n.proteinG(), n.fatG(), n.carbsG(), n.fiberG(), entry.allergenWarning());
        }).toList());
    }

    static List<TemplateEntry> readTemplate(String json) {
        return JSON.readValue(json, TEMPLATE).stream()
                .map(row -> new TemplateEntry(row.mealType(), row.kind(), row.refId(), row.nameSr(), row.nameEn(),
                        row.amount(), new Nutrients(row.kcal(), row.proteinG(), row.fatG(), row.carbsG(), row.fiberG()),
                        row.allergenWarning()))
                .toList();
    }
}
