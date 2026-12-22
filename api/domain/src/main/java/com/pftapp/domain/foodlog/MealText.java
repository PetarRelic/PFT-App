package com.pftapp.domain.foodlog;

import com.pftapp.domain.food.MealType;
import com.pftapp.domain.food.SerbianText;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Pattern;

/** AIL-1: what the user typed about a meal. */
public record MealText(String value) {

    public static final int MIN_LENGTH = 1;
    public static final int MAX_LENGTH = 300;

    /** The words that name a meal, without accents, in any Serbian case. */
    private static final Map<MealType, Pattern> MEAL_WORDS = Map.of(
            MealType.BREAKFAST, Pattern.compile("\\b(doruc(ak|k[aeiou]\\w*)|breakfast)\\b"),
            MealType.LUNCH, Pattern.compile("\\b(ruc(ak|k[aeiou]\\w*)|lunch)\\b"),
            MealType.DINNER, Pattern.compile("\\b(vecer[aeiou]\\w*|dinner|supper)\\b"),
            MealType.SNACK, Pattern.compile("\\b(uzin[aeiou]\\w*|snack)\\b"));

    public static boolean isValid(String text) {
        return text != null && !text.isBlank() && text.strip().length() <= MAX_LENGTH;
    }

    /** CCH-1: lower case, trimmed, single spaces, Cyrillic turned into Latin. */
    public String normalised() {
        return SerbianText.lowerLatin(value).strip().replaceAll("\\s+", " ");
    }

    /** AIL-a: the meal the text names, when it names exactly one. */
    public Optional<MealType> namedMeal() {
        String plain = SerbianText.plain(value);
        List<MealType> named = MEAL_WORDS.entrySet().stream()
                .filter(meal -> meal.getValue().matcher(plain).find())
                .map(Map.Entry::getKey)
                .toList();
        return named.size() == 1 ? Optional.of(named.getFirst()) : Optional.empty();
    }
}
