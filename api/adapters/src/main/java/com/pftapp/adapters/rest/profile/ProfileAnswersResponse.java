package com.pftapp.adapters.rest.profile;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.pftapp.domain.onboarding.Answers;
import com.pftapp.domain.onboarding.OnboardingStep;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ProfileAnswersResponse(
        OnboardingProgressResponse onboarding,
        BodyDto body,
        GoalDto goal,
        TrainingDto training,
        FoodDto food,
        HealthDto health) {

    static ProfileAnswersResponse from(Answers answers, OnboardingStep nextStep) {
        return new ProfileAnswersResponse(
                new OnboardingProgressResponse(nextStep, answers.isComplete()),
                answers.body().map(BodyDto::from).orElse(null),
                answers.goal().map(GoalDto::from).orElse(null),
                answers.training().map(TrainingDto::from).orElse(null),
                answers.food().map(FoodDto::from).orElse(null),
                answers.health().map(HealthDto::from).orElse(null));
    }
}
