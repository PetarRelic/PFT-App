package com.pftapp.adapters.anthropic;

import com.pftapp.application.foodlog.AppLanguage;
import com.pftapp.application.foodlog.Correction;
import com.pftapp.application.foodlog.MealQuestion;
import com.pftapp.domain.food.Fingerprint;
import com.pftapp.domain.foodlog.EstimateProblem;
import com.pftapp.domain.foodlog.EstimatedFood;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

/** What Claude is told (resources/prompts/meal-text.md) and asked. The user's text is always marked as data (AIL-e). */
final class MealPrompt {

    private static final String RESOURCE = "/prompts/meal-text.md";
    private static final int VERSION_LENGTH = 12;

    static final String SYSTEM = resource();

    /** CCH-6: follows from the prompt and the answer format, so a change can't be forgotten. */
    static final String VERSION = Fingerprint.of(SYSTEM + MealAnswer.SCHEMA).substring(0, VERSION_LENGTH);

    private MealPrompt() {
    }

    static String userMessage(MealQuestion question) {
        String text = question.text().value().replaceAll("[<>]", " ").strip();
        String appLanguage = question.language() == AppLanguage.SR ? "Serbian" : "English";
        String message = "<meal_text>" + text + "</meal_text>\nThe app is shown in " + appLanguage
                + "; use that language for names only when the note's own language is unclear.";
        return question.corrections().isEmpty() ? message : message + "\n\n" + correctionRequest(question.corrections());
    }

    /** AIL-13. */
    private static String correctionRequest(List<Correction> corrections) {
        String rows = IntStream.range(0, corrections.size())
                .mapToObj(i -> (i + 1) + ". " + describe(corrections.get(i)))
                .collect(Collectors.joining("\n"));
        return "You answered this note before, and these rows failed their checks. Answer with exactly " + corrections.size()
                + " corrected row(s), one for each, in this order, and leave out all other foods:\n" + rows;
    }

    private static String describe(Correction correction) {
        EstimatedFood food = correction.food();
        String reasons = correction.problems().stream().map(MealPrompt::reason).collect(Collectors.joining("; "));
        return String.format(Locale.ROOT, "%s: grams %s, per 100 g kcal %s, protein %s, fat %s, carbs %s, fiber %s. Problem: %s",
                food.name().replaceAll("[<>]", " "), food.grams(), food.per100g().kcal(), food.per100g().proteinG(),
                food.per100g().fatG(), food.per100g().carbsG(), food.per100g().fiberG().orElse(0), reasons);
    }

    private static String reason(EstimateProblem problem) {
        return switch (problem) {
            case NAME -> "the name must have 1 to 80 characters";
            case GRAMS -> "grams must be from 1 to 2000";
            case VALUES -> "values per 100 g can't be negative, kcal is at most 900, and protein, fat, carbs and fiber"
                    + " together are at most 100";
            case ENERGY -> "kcal does not match 4 x protein + 4 x carbs + 9 x fat + 2 x fiber";
        };
    }

    private static String resource() {
        try (InputStream in = MealPrompt.class.getResourceAsStream(RESOURCE)) {
            if (in == null) {
                throw new IllegalStateException("Missing " + RESOURCE);
            }
            return new String(in.readAllBytes(), StandardCharsets.UTF_8).replace("\r\n", "\n");
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
