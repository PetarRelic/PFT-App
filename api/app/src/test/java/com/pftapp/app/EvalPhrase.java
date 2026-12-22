package com.pftapp.app;

import com.pftapp.domain.food.SerbianText;
import com.pftapp.domain.foodlog.DraftRow;
import com.pftapp.domain.foodlog.EstimatedFood;
import com.pftapp.domain.onboarding.Allergen;
import org.yaml.snakeyaml.Yaml;

import java.io.IOException;
import java.io.Reader;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

/** One phrase of evals/ail-phrases.yaml with the foods it should give (Q5, Q9). */
record EvalPhrase(String id, String text, List<ExpectedFood> foods) {

    private static final double TOLERANCE = 0.25;
    /** 25% of black coffee's 3 kcal is less than one: small numbers get some room. */
    private static final double SMALLEST_KCAL_ROOM = 10;

    record ExpectedFood(List<String> names, double grams, double kcal, Set<Allergen> allergens) {

        private boolean isNamed(String rowName) {
            String words = " " + SerbianText.plain(rowName) + " ";
            return names.stream().anyMatch(name -> words.contains(" " + SerbianText.plain(name) + " "));
        }

        private List<String> problems(List<EstimatedFood> rows) {
            Optional<EstimatedFood> found = rows.stream().filter(row -> isNamed(row.name())).findFirst();
            if (found.isEmpty()) {
                return List.of(names.getFirst() + " not found in " + rows.stream().map(EstimatedFood::name).toList());
            }
            EstimatedFood row = found.get();
            double rowKcal = new DraftRow.Estimate(row).nutrients().kcal();
            List<String> problems = new ArrayList<>();
            if (Math.abs(row.grams() - grams) > TOLERANCE * grams) {
                problems.add(String.format(Locale.ROOT, "%s: %.0f g, expected about %.0f g", row.name(), row.grams(), grams));
            }
            if (Math.abs(rowKcal - kcal) > Math.max(TOLERANCE * kcal, SMALLEST_KCAL_ROOM)) {
                problems.add(String.format(Locale.ROOT, "%s: %.0f kcal, expected about %.0f kcal", row.name(), rowKcal, kcal));
            }
            if (!row.allergens().containsAll(allergens)) {
                problems.add(row.name() + ": allergens " + row.allergens() + ", expected " + allergens);
            }
            return problems;
        }
    }

    /** Empty when the phrase passes. */
    List<String> problems(List<DraftRow> rows) {
        List<EstimatedFood> found = rows.stream().map(row -> ((DraftRow.Estimate) row).food()).toList();
        if (foods.isEmpty()) {
            return found.isEmpty() ? List.of() : List.of("no food expected, got " + found.stream().map(EstimatedFood::name).toList());
        }
        return foods.stream().flatMap(food -> food.problems(found).stream()).toList();
    }

    static List<EvalPhrase> read(Path file) throws IOException {
        try (Reader reader = Files.newBufferedReader(file)) {
            List<Map<String, Object>> phrases = new Yaml().load(reader);
            return phrases.stream().map(EvalPhrase::phrase).toList();
        }
    }

    @SuppressWarnings("unchecked")
    private static EvalPhrase phrase(Map<String, Object> yaml) {
        List<Map<String, Object>> foods = (List<Map<String, Object>>) yaml.get("foods");
        return new EvalPhrase((String) yaml.get("id"), (String) yaml.get("text"), foods.stream().map(EvalPhrase::food).toList());
    }

    @SuppressWarnings("unchecked")
    private static ExpectedFood food(Map<String, Object> yaml) {
        List<String> allergens = (List<String>) yaml.getOrDefault("allergens", List.of());
        return new ExpectedFood((List<String>) yaml.get("names"), ((Number) yaml.get("grams")).doubleValue(),
                ((Number) yaml.get("kcal")).doubleValue(), allergens.stream().map(Allergen::valueOf).collect(Collectors.toSet()));
    }
}
