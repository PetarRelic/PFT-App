package com.pftapp.app;

import com.pftapp.adapters.anthropic.AnthropicMealTextInterpreter;
import com.pftapp.adapters.anthropic.AnthropicSettings;
import com.pftapp.application.foodlog.AiUnavailableException;
import com.pftapp.application.foodlog.AiUsage;
import com.pftapp.application.foodlog.AppLanguage;
import com.pftapp.application.foodlog.EstimateFoods;
import com.pftapp.application.foodlog.EstimatedMeal;
import com.pftapp.domain.foodlog.MealText;
import org.junit.jupiter.api.Assumptions;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Properties;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The accuracy check with the real model (docs/specs/ai-food-logging.md, "Testing and evals"). It costs about $0.01, so
 * its name keeps it out of every normal build. Run it from the api folder:
 * {@code mvnw -pl app -am test -Dtest=AiFoodLogEval -Dsurefire.failIfNoSpecifiedTests=false}
 */
class AiFoodLogEval {

    private static final int PASSES_NEEDED = 27;
    private static final Path REPO = Path.of("").toAbsolutePath().getParent().getParent();
    private static final Path PHRASES = REPO.resolve("evals/ail-phrases.yaml");
    private static final Path RESULTS = REPO.resolve("evals/results.csv");
    private static final String RESULTS_HEADER = "date,model,effort,prompt_version,passed,phrases,input_tokens,output_tokens,cost_usd\n";

    private int passed;
    private AiUsage usage = AiUsage.NONE;

    @Test
    @DisplayName("Q5, Q9: at least 27 of 30 phrases give the expected foods, grams and kcal")
    void accuracy() throws IOException {
        Properties env = localEnv();
        String apiKey = setting(env, "ANTHROPIC_API_KEY", "");
        Assumptions.assumeFalse(apiKey.isBlank(), "Set ANTHROPIC_API_KEY, for example in the .env file at the top of the repo");
        String model = setting(env, "AI_FOOD_LOG_MODEL", "claude-haiku-5-5");
        String effort = setting(env, "AI_FOOD_LOG_EFFORT", "low");
        AnthropicMealTextInterpreter claude = new AnthropicMealTextInterpreter(new AnthropicSettings(apiKey,
                URI.create("https://api.anthropic.com"), model, effort,
                Double.parseDouble(setting(env, "AI_FOOD_LOG_INPUT_PRICE_USD", "0.10")),
                Double.parseDouble(setting(env, "AI_FOOD_LOG_OUTPUT_PRICE_USD", "0.50"))));
        List<EvalPhrase> phrases = EvalPhrase.read(PHRASES);

        phrases.forEach(phrase -> check(phrase, new EstimateFoods(claude, Clock.systemUTC())));

        System.out.printf(Locale.ROOT, "%n%d of %d phrases pass. Tokens: %d in, %d out. Cost: $%.4f%n", passed, phrases.size(),
                usage.inputTokens(), usage.outputTokens(), usage.costUsd());
        save(String.format(Locale.ROOT, "%s,%s,%s,%s,%d,%d,%d,%d,%.6f%n", LocalDate.now(), model, effort,
                claude.promptVersion(), passed, phrases.size(), usage.inputTokens(), usage.outputTokens(), usage.costUsd()));
        assertThat(passed).as("phrases that pass, of " + phrases.size()).isGreaterThanOrEqualTo(PASSES_NEEDED);
    }

    private void check(EvalPhrase phrase, EstimateFoods estimateFoods) {
        try {
            EstimatedMeal meal = estimateFoods.estimate(new MealText(phrase.text()), AppLanguage.SR, List.of());
            usage = usage.plus(meal.usage());
            List<String> problems = phrase.problems(meal.rows());
            passed += problems.isEmpty() ? 1 : 0;
            System.out.println((problems.isEmpty() ? "PASS " : "FAIL ") + phrase.id() + ": " + phrase.text());
            problems.forEach(problem -> System.out.println("       " + problem));
        } catch (AiUnavailableException e) {
            usage = usage.plus(e.usage());
            System.out.println("FAIL " + phrase.id() + ": the AI gave no answer, " + e.getMessage());
        }
    }

    private static void save(String line) throws IOException {
        if (Files.notExists(RESULTS)) {
            Files.writeString(RESULTS, RESULTS_HEADER);
        }
        Files.writeString(RESULTS, line, StandardOpenOption.APPEND);
    }

    private static Properties localEnv() throws IOException {
        Properties env = new Properties();
        Path file = REPO.resolve(".env");
        if (Files.exists(file)) {
            try (InputStream in = Files.newInputStream(file)) {
                env.load(in);
            }
        }
        return env;
    }

    private static String setting(Properties env, String name, String otherwise) {
        return Optional.ofNullable(System.getenv(name)).orElse(env.getProperty(name, otherwise));
    }
}
