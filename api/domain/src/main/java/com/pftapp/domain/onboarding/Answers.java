package com.pftapp.domain.onboarding;

import java.time.LocalDate;
import java.util.Arrays;
import java.util.Optional;

/**
 * Everything the user answered so far (PRF-00c). A step that is not answered yet is empty.
 * The plan date is set when the questionnaire is completed (PRF-00f) and moved on each profile edit (PRF-05b).
 */
public record Answers(
        Optional<BodyData> body,
        Optional<GoalChoice> goal,
        Optional<TrainingChoice> training,
        Optional<FoodChoice> food,
        Optional<HealthChoice> health,
        Optional<LocalDate> planDate) {

    public static Answers empty() {
        return new Answers(Optional.empty(), Optional.empty(), Optional.empty(), Optional.empty(), Optional.empty(),
                Optional.empty());
    }

    public Answers withBody(BodyData value) {
        return new Answers(Optional.of(value), goal, training, food, health, planDate);
    }

    public Answers withGoal(GoalChoice value) {
        return new Answers(body, Optional.of(value), training, food, health, planDate);
    }

    public Answers withTraining(TrainingChoice value) {
        return new Answers(body, goal, Optional.of(value), food, health, planDate);
    }

    public Answers withFood(FoodChoice value) {
        return new Answers(body, goal, training, Optional.of(value), health, planDate);
    }

    public Answers withHealth(HealthChoice value) {
        return new Answers(body, goal, training, food, Optional.of(value), planDate);
    }

    public Answers completedOn(LocalDate day) {
        return new Answers(body, goal, training, food, health, Optional.of(day));
    }

    public boolean isComplete() {
        return planDate.isPresent();
    }

    public boolean isAnswered(OnboardingStep step) {
        return switch (step) {
            case BODY -> body.isPresent();
            case GOAL -> goal.isPresent();
            case TRAINING -> training.isPresent();
            case FOOD -> food.isPresent();
            case HEALTH -> health.isPresent();
            case SUMMARY -> isComplete();
        };
    }

    /** Steps are answered in order, so a step can be saved only after the ones before it. */
    public boolean hasAnsweredStepsBefore(OnboardingStep step) {
        return Arrays.stream(OnboardingStep.values())
                .filter(earlier -> earlier.compareTo(step) < 0)
                .allMatch(this::isAnswered);
    }
}
