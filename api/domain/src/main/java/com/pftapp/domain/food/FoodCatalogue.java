package com.pftapp.domain.food;

import com.pftapp.domain.onboarding.Allergen;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.Collection;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/** The food catalogue (FOOD-1), in file order. */
public final class FoodCatalogue {

    private static final String RESOURCE = "/catalogue/foods.csv";
    private static final String HEADER = "id;name_sr;name_en;group;kcal;protein;fat;carbs;fiber;allergens;unit;source";
    private static final int COLUMNS = 12;
    private static final String SOURCE_PATTERN = "usda:\\d+|label:\\S.*";
    private static final double MAX_GRAMS_IN_100_G = 100;

    private final Map<String, Food> foods = new LinkedHashMap<>();

    private final String version;

    private FoodCatalogue(List<Food> rows, String version) {
        this.version = version;
        for (Food food : rows) {
            if (foods.putIfAbsent(food.id(), food) != null) {
                throw new IllegalArgumentException("Food id repeats: " + food.id());
            }
        }
    }

    public static FoodCatalogue standard() {
        return parse(resource(RESOURCE));
    }

    /** FOOD-4: an unknown value, a missing name or source, an impossible amount or a repeated id is refused. */
    public static FoodCatalogue parse(String csv) {
        return new FoodCatalogue(CatalogueColumns.dataLines(csv, HEADER).stream().map(FoodCatalogue::row).toList(),
                Fingerprint.of(csv));
    }

    /** CCH-1: changes whenever the catalogue's content does. */
    public String version() {
        return version;
    }

    public List<Food> all() {
        return List.copyOf(foods.values());
    }

    public Optional<Food> find(String id) {
        return Optional.ofNullable(foods.get(id));
    }

    /** FOOD-6: up to 20 foods whose name holds every word, names that start with the search first. */
    public List<Food> search(String query) {
        return search(foods.values(), query);
    }

    /** FOOD-6 on any foods, for example my foods (UFD-3). */
    public static List<Food> search(Collection<Food> foods, String query) {
        return FoodSearch.of(query).map(search -> foods.stream()
                        .filter(search::matches)
                        .sorted(Comparator.comparing((Food food) -> !search.startsName(food)))
                        .limit(FoodSearch.MAX_RESULTS)
                        .toList())
                .orElse(List.of());
    }

    static String resource(String path) {
        try (InputStream in = FoodCatalogue.class.getResourceAsStream(path)) {
            if (in == null) {
                throw new IllegalStateException("Missing " + path);
            }
            return new String(in.readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private static Food row(String line) {
        String[] columns = CatalogueColumns.split(line, COLUMNS);
        Nutrients per100g = new Nutrients(
                CatalogueColumns.number(columns[4], line),
                CatalogueColumns.number(columns[5], line),
                CatalogueColumns.number(columns[6], line),
                CatalogueColumns.number(columns[7], line),
                CatalogueColumns.number(columns[8], line));
        checkAmounts(per100g, line);
        String source = CatalogueColumns.required(columns[11], line);
        if (!source.matches(SOURCE_PATTERN)) {
            throw new IllegalArgumentException("Unknown source: " + line);
        }
        return new Food(
                CatalogueColumns.required(columns[0], line),
                CatalogueColumns.required(columns[1], line),
                CatalogueColumns.required(columns[2], line),
                FoodCategory.valueOf(columns[3].strip()),
                per100g,
                CatalogueColumns.enumSet(columns[9], Allergen.class, Allergen::valueOf),
                unit(columns[10], line),
                source);
    }

    private static void checkAmounts(Nutrients per100g, String line) {
        double grams = per100g.proteinG() + per100g.fatG() + per100g.carbsG() + per100g.fiberG();
        if (grams > MAX_GRAMS_IN_100_G) {
            throw new IllegalArgumentException("More than 100 g of nutrients in 100 g: " + line);
        }
        if (!KcalCheck.passes(per100g)) {
            throw new IllegalArgumentException("kcal does not match protein, fat and carbs: " + line);
        }
    }

    private static Optional<HouseholdUnit> unit(String column, String line) {
        List<String> parts = CatalogueColumns.list(column);
        if (parts.isEmpty()) {
            return Optional.empty();
        }
        if (parts.size() != 3) {
            throw new IllegalArgumentException("A unit is name_sr|name_en|grams: " + line);
        }
        return Optional.of(new HouseholdUnit(parts.get(0), parts.get(1), CatalogueColumns.number(parts.get(2), line)));
    }
}
