package com.pftapp.domain.onboarding;

import com.pftapp.domain.calories.Pace;
import com.pftapp.domain.macros.CarbStyle;
import com.pftapp.domain.profile.ActivityLevel;
import com.pftapp.domain.profile.Experience;
import com.pftapp.domain.profile.HealthCondition;
import com.pftapp.domain.profile.Sex;

import java.time.Instant;
import java.time.LocalDate;
import java.util.EnumSet;
import java.util.Set;

/** Answers for the CAL-A person (male, 35, 180 cm, 95 kg, moderate) on {@link #PLAN_DATE}. */
public final class OnboardingFixtures {

    public static final LocalDate PLAN_DATE = LocalDate.of(2026, 12, 1);
    public static final Instant ACCEPTED_AT = Instant.parse("2026-12-01T08:00:00Z");

    private OnboardingFixtures() {
    }

    public static BodyData calABody() {
        return new BodyData(Sex.MALE, LocalDate.of(1991, 6, 15), 180, 95, ActivityLevel.MODERATE);
    }

    public static GoalChoice calAGoal() {
        return new GoalChoice(85, Pace.THREE_QUARTERS_PERCENT);
    }

    public static TrainingChoice fourGymDays() {
        return new TrainingChoice(4, 60, Experience.BEGINNER, EnumSet.allOf(Equipment.class));
    }

    public static FoodChoice balancedFourMeals() {
        return new FoodChoice(DietType.OMNIVORE, Set.of(), Set.of(FoodGroup.FISH), 4, CarbStyle.BALANCED);
    }

    public static HealthChoice healthyAndAccepted() {
        return new HealthChoice(Set.of(), Disclaimer.CURRENT_VERSION, ACCEPTED_AT);
    }

    public static HealthChoice withCondition(HealthCondition condition) {
        return new HealthChoice(Set.of(condition), Disclaimer.CURRENT_VERSION, ACCEPTED_AT);
    }

    public static Answers allStepsAnswered() {
        return Answers.empty()
                .withBody(calABody())
                .withGoal(calAGoal())
                .withTraining(fourGymDays())
                .withFood(balancedFourMeals())
                .withHealth(healthyAndAccepted());
    }
}
