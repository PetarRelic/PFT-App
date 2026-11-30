package com.pftapp.domain.food;

import java.text.Normalizer;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

/** FOOD-6: matching ignores case, Serbian accents and word order. */
final class FoodSearch {

    static final int MAX_RESULTS = 20;
    private static final int MIN_LETTERS = 2;

    private final String text;
    private final List<String> words;

    private FoodSearch(String text) {
        this.text = text;
        this.words = Arrays.stream(text.split("\\s+")).filter(word -> !word.isEmpty()).toList();
    }

    static Optional<FoodSearch> of(String query) {
        String text = plain(query == null ? "" : query);
        return text.length() < MIN_LETTERS ? Optional.empty() : Optional.of(new FoodSearch(text));
    }

    boolean matches(Food food) {
        return matches(plain(food.nameSr())) || matches(plain(food.nameEn()));
    }

    boolean startsName(Food food) {
        return plain(food.nameSr()).startsWith(text) || plain(food.nameEn()).startsWith(text)
                || plain(food.nameSr()).startsWith(words.getFirst()) || plain(food.nameEn()).startsWith(words.getFirst());
    }

    private boolean matches(String name) {
        return words.stream().allMatch(name::contains);
    }

    /** Lower case, đ as dj, other accents removed (č, ć, š, ž). */
    static String plain(String value) {
        String lower = value.strip().toLowerCase(Locale.ROOT).replace("đ", "dj");
        return Normalizer.normalize(lower, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
    }
}
