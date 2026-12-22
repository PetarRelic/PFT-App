package com.pftapp.application.testing;

import com.pftapp.application.foodlog.AiUnavailableException;
import com.pftapp.application.foodlog.AiUsage;
import com.pftapp.application.foodlog.MealInterpretation;
import com.pftapp.application.foodlog.MealQuestion;
import com.pftapp.application.foodlog.MealTextInterpreter;
import com.pftapp.domain.foodlog.EstimatedFood;

import java.time.Duration;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.function.Supplier;

/** Gives scripted answers in order, and remembers what it was asked. */
public class FakeMealTextInterpreter implements MealTextInterpreter {

    public static final AiUsage USAGE = new AiUsage(1500, 400, 0.00035);

    private final Deque<Supplier<MealInterpretation>> answers = new ArrayDeque<>();
    private final List<MealQuestion> questions = new ArrayList<>();
    private final List<Duration> timeLimits = new ArrayList<>();
    private String promptVersion = "1";

    public void answers(EstimatedFood... foods) {
        answers.add(() -> new MealInterpretation(List.of(foods), USAGE));
    }

    /** Runs {@code meanwhile}, for example to let time pass, and then answers. */
    public void answersAfter(Runnable meanwhile, EstimatedFood... foods) {
        answers.add(() -> {
            meanwhile.run();
            return new MealInterpretation(List.of(foods), USAGE);
        });
    }

    public void fails() {
        answers.add(() -> {
            throw new AiUnavailableException("scripted failure", AiUsage.NONE);
        });
    }

    public void usePromptVersion(String version) {
        promptVersion = version;
    }

    public List<MealQuestion> questions() {
        return questions;
    }

    public List<Duration> timeLimits() {
        return timeLimits;
    }

    @Override
    public MealInterpretation interpret(MealQuestion question, Duration timeLimit) {
        questions.add(question);
        timeLimits.add(timeLimit);
        return answers.remove().get();
    }

    @Override
    public String promptVersion() {
        return promptVersion;
    }

    @Override
    public String model() {
        return "fake-model";
    }
}
