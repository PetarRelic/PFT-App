package com.pftapp.domain.food;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/** The recipes (RCP-1), in file order. */
public final class RecipeBook {

    private static final String RESOURCE = "/catalogue/recipes.csv";
    private static final String HEADER = "id;name_sr;name_en;meal_types;servings;prep_min;ingredients;steps_sr;steps_en";
    private static final int COLUMNS = 9;
    private static final double MIN_KCAL = 100;
    private static final double MAX_KCAL = 1200;

    private final Map<String, Recipe> recipes = new LinkedHashMap<>();

    private RecipeBook(List<Recipe> rows) {
        for (Recipe recipe : rows) {
            if (recipes.putIfAbsent(recipe.id(), recipe) != null) {
                throw new IllegalArgumentException("Recipe id repeats: " + recipe.id());
            }
        }
    }

    public static RecipeBook standard(FoodCatalogue catalogue) {
        return parse(FoodCatalogue.resource(RESOURCE), catalogue);
    }

    /** RCP-3. */
    public static RecipeBook parse(String csv, FoodCatalogue catalogue) {
        return new RecipeBook(CatalogueColumns.dataLines(csv, HEADER).stream()
                .map(line -> row(line, catalogue))
                .toList());
    }

    public List<Recipe> all() {
        return List.copyOf(recipes.values());
    }

    public Optional<Recipe> find(String id) {
        return Optional.ofNullable(recipes.get(id));
    }

    public List<MealOption> options() {
        return recipes.values().stream().map(Recipe::toOption).toList();
    }

    private static Recipe row(String line, FoodCatalogue catalogue) {
        String[] columns = CatalogueColumns.split(line, COLUMNS);
        List<String> stepsSr = CatalogueColumns.list(columns[7]);
        List<String> stepsEn = CatalogueColumns.list(columns[8]);
        if (stepsSr.isEmpty() || stepsSr.size() != stepsEn.size()) {
            throw new IllegalArgumentException("Steps missing in a language: " + line);
        }
        Recipe recipe = new Recipe(
                CatalogueColumns.required(columns[0], line),
                CatalogueColumns.required(columns[1], line),
                CatalogueColumns.required(columns[2], line),
                CatalogueColumns.enumSet(columns[3], MealType.class, MealType::valueOf),
                (int) CatalogueColumns.number(columns[4], line),
                (int) CatalogueColumns.number(columns[5], line),
                ingredients(columns[6], line, catalogue),
                stepsSr,
                stepsEn);
        check(recipe, line);
        return recipe;
    }

    private static List<Ingredient> ingredients(String column, String line, FoodCatalogue catalogue) {
        List<Ingredient> ingredients = CatalogueColumns.list(column).stream().map(part -> {
            String[] idAndGrams = part.split(":");
            if (idAndGrams.length != 2) {
                throw new IllegalArgumentException("An ingredient is foodId:grams: " + line);
            }
            Food food = catalogue.find(idAndGrams[0].strip())
                    .orElseThrow(() -> new IllegalArgumentException("Unknown food " + idAndGrams[0] + ": " + line));
            return new Ingredient(food, CatalogueColumns.number(idAndGrams[1], line));
        }).toList();
        if (ingredients.isEmpty()) {
            throw new IllegalArgumentException("No ingredients: " + line);
        }
        return ingredients;
    }

    private static void check(Recipe recipe, String line) {
        if (recipe.mealTypes().isEmpty()) {
            throw new IllegalArgumentException("No meal type: " + line);
        }
        if (recipe.servings() < 1) {
            throw new IllegalArgumentException("No servings: " + line);
        }
        double kcal = recipe.perServing().kcal();
        if (kcal < MIN_KCAL || kcal > MAX_KCAL) {
            throw new IllegalArgumentException("A serving must be 100 to 1200 kcal: " + line);
        }
    }
}
