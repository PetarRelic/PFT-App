package com.pftapp.domain.food;

import java.util.Arrays;
import java.util.List;
import java.util.Optional;

/** FOOD-6: matching ignores case, Serbian accents, Cyrillic or Latin, and word order. */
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
        String text = SerbianText.plain(query == null ? "" : query);
        return text.length() < MIN_LETTERS ? Optional.empty() : Optional.of(new FoodSearch(text));
    }

    boolean matches(Food food) {
        return matches(SerbianText.plain(food.nameSr())) || matches(SerbianText.plain(food.nameEn()));
    }

    boolean startsName(Food food) {
        return SerbianText.plain(food.nameSr()).startsWith(text) || SerbianText.plain(food.nameEn()).startsWith(text)
                || SerbianText.plain(food.nameSr()).startsWith(words.getFirst()) || SerbianText.plain(food.nameEn()).startsWith(words.getFirst());
    }

    private boolean matches(String name) {
        return words.stream().allMatch(name::contains);
    }
}
