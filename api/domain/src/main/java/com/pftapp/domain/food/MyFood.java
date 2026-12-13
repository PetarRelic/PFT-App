package com.pftapp.domain.food;

import com.pftapp.domain.onboarding.Allergen;
import com.pftapp.domain.scan.Barcode;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.OptionalDouble;
import java.util.Set;
import java.util.function.BiConsumer;

/** UFD-1: a food one user saved, by scanning or by hand. Logged and used in my meals like a catalogue food (UFD-3). */
public record MyFood(String id, String name, MyFoodNutrients per100g, OptionalDouble servingG, Optional<Barcode> barcode,
                     FoodCategory group, Set<Allergen> allergens, MyFoodSource source) {

    public static final String ID_PREFIX = "my:";
    private static final int MAX_NAME_LENGTH = 80;
    private static final double MAX_KCAL = 900;
    private static final double MAX_GRAMS_IN_100_G = 100;
    private static final double MIN_SERVING_G = 1;
    private static final double MAX_SERVING_G = 1000;
    private static final HouseholdUnit SERVING = new HouseholdUnit("porcija", "serving", 0);

    public MyFood {
        allergens = Set.copyOf(allergens);
    }

    /** UFD-1, UFD-2: the request fields that break a rule. */
    public static List<String> problems(String name, MyFoodNutrients values, OptionalDouble servingG) {
        List<String> problems = new ArrayList<>();
        if (name == null || name.isBlank() || name.strip().length() > MAX_NAME_LENGTH) {
            problems.add("name");
        }
        BiConsumer<String, Double> notNegative = (field, value) -> {
            if (value < 0) {
                problems.add(field);
            }
        };
        if (values.kcal() < 0 || values.kcal() > MAX_KCAL) {
            problems.add("kcal");
        }
        notNegative.accept("proteinG", values.proteinG());
        notNegative.accept("fatG", values.fatG());
        notNegative.accept("carbsG", values.carbsG());
        values.fiberG().ifPresent(value -> notNegative.accept("fiberG", value));
        values.saltG().ifPresent(value -> notNegative.accept("saltG", value));
        if (problems.isEmpty() && grams(values) > MAX_GRAMS_IN_100_G) {
            problems.add("carbsG");
        }
        values.sugarsG().ifPresent(sugars -> {
            if (sugars < 0 || sugars > values.carbsG()) {
                problems.add("sugarsG");
            }
        });
        values.saturatedFatG().ifPresent(saturated -> {
            if (saturated < 0 || saturated > values.fatG()) {
                problems.add("saturatedFatG");
            }
        });
        servingG.ifPresent(grams -> {
            if (grams < MIN_SERVING_G || grams > MAX_SERVING_G) {
                problems.add("servingG");
            }
        });
        return problems;
    }

    /** UFD-3: the id part of a my: food id, or empty for a catalogue id. */
    public static Optional<String> idFrom(String foodId) {
        return foodId.startsWith(ID_PREFIX) ? Optional.of(foodId.substring(ID_PREFIX.length())) : Optional.empty();
    }

    public String foodId() {
        return ID_PREFIX + id;
    }

    /** UFD-3: the same name in both languages, the serving as a household unit. */
    public Food toFood() {
        Optional<HouseholdUnit> unit = servingG.isPresent()
                ? Optional.of(new HouseholdUnit(SERVING.nameSr(), SERVING.nameEn(), servingG.getAsDouble()))
                : Optional.empty();
        return new Food(foodId(), name, name, group, per100g.main(), allergens, unit,
                "mine:" + source.name().toLowerCase(Locale.ROOT));
    }

    private static double grams(MyFoodNutrients values) {
        return values.proteinG() + values.fatG() + values.carbsG() + values.fiberG().orElse(0);
    }
}
