package com.pftapp.application.foodlog;

import com.pftapp.domain.food.FoodName;
import com.pftapp.domain.food.MyFood;
import com.pftapp.domain.food.Portion;
import com.pftapp.domain.foodlog.DraftRow;
import com.pftapp.domain.foodlog.EstimatedFood;
import com.pftapp.domain.foodlog.MealText;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

/** Asks the AI about a text, checks every row, and asks at most once more for rows that fail (AIL-12, AIL-13). */
public class EstimateFoods {

    /** AIL-1: for the whole request, a retry included. */
    private static final Duration TIME_LIMIT = Duration.ofSeconds(10);

    private final MealTextInterpreter interpreter;
    private final Clock clock;

    public EstimateFoods(MealTextInterpreter interpreter, Clock clock) {
        this.interpreter = interpreter;
        this.clock = clock;
    }

    /** @throws AiUnavailableException when the first answer fails; a failed retry only loses the rows it was for */
    public EstimatedMeal estimate(MealText text, AppLanguage language, List<MyFood> myFoods) {
        Instant deadline = clock.instant().plus(TIME_LIMIT);
        MealInterpretation answer = interpreter.interpret(new MealQuestion(text, language, List.of()), TIME_LIMIT);
        List<EstimatedFood> foods = new ArrayList<>(answer.foods().stream().limit(MealDraft.MAX_ROWS).toList());
        List<Integer> failing = failing(foods, myFoods);
        Duration timeLeft = Duration.between(clock.instant(), deadline);
        if (failing.isEmpty() || !timeLeft.isPositive()) {
            return checked(foods, myFoods, 1, answer.usage());
        }
        AiUsage retryUsage = askAgain(new MealQuestion(text, language, corrections(foods, failing)), timeLeft, foods, failing);
        return checked(foods, myFoods, 2, answer.usage().plus(retryUsage));
    }

    String promptVersion() {
        return interpreter.promptVersion();
    }

    String model() {
        return interpreter.model();
    }

    /** Puts the corrected rows in the places of the failing ones, and returns what the call used. */
    private AiUsage askAgain(MealQuestion question, Duration timeLeft, List<EstimatedFood> foods, List<Integer> failing) {
        try {
            MealInterpretation answer = interpreter.interpret(question, timeLeft);
            if (answer.foods().size() == failing.size()) {
                for (int i = 0; i < failing.size(); i++) {
                    foods.set(failing.get(i), answer.foods().get(i));
                }
            }
            return answer.usage();
        } catch (AiUnavailableException e) {
            return e.usage();
        }
    }

    private static List<Correction> corrections(List<EstimatedFood> foods, List<Integer> failing) {
        return failing.stream().map(foods::get).map(food -> new Correction(food, food.problems())).toList();
    }

    private static List<Integer> failing(List<EstimatedFood> foods, List<MyFood> myFoods) {
        List<Integer> failing = new ArrayList<>();
        for (int i = 0; i < foods.size(); i++) {
            if (row(foods.get(i), myFoods).isEmpty()) {
                failing.add(i);
            }
        }
        return failing;
    }

    private static EstimatedMeal checked(List<EstimatedFood> foods, List<MyFood> myFoods, int calls, AiUsage usage) {
        List<DraftRow> rows = new ArrayList<>();
        List<String> couldNotWorkOut = new ArrayList<>();
        foods.forEach(food -> row(food, myFoods).ifPresentOrElse(rows::add, () -> couldNotWorkOut.add(food.name())));
        couldNotWorkOut.removeIf(name -> Objects.isNull(name) || name.isBlank());
        return new EstimatedMeal(Collections.unmodifiableList(rows), Collections.unmodifiableList(couldNotWorkOut), calls, usage);
    }

    /** AIL-12: my own values win over the AI's, so then only the grams must be right. Empty when a check fails. */
    private static Optional<DraftRow> row(EstimatedFood food, List<MyFood> myFoods) {
        Optional<MyFood> mine = myFoods.stream().filter(candidate -> FoodName.areSame(candidate.name(), food.name())).findFirst();
        if (mine.isPresent() && Portion.isValidGrams(food.grams())) {
            return Optional.of(new DraftRow.Known(mine.get().toFood(), food.grams(), food.amountSource()));
        }
        return food.problems().isEmpty() ? Optional.of(new DraftRow.Estimate(food)) : Optional.empty();
    }
}
