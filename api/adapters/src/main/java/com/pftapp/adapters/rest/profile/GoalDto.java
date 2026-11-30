package com.pftapp.adapters.rest.profile;

import com.pftapp.adapters.rest.RequiredFields;
import com.pftapp.domain.calories.Pace;
import com.pftapp.domain.onboarding.GoalChoice;

public record GoalDto(Double goalWeightKg, Pace pace) {

    public static GoalDto from(GoalChoice goal) {
        return new GoalDto(goal.goalWeightKg(), goal.pace());
    }

    GoalChoice toDomain() {
        new RequiredFields().check(goalWeightKg, "goalWeightKg").check(pace, "pace").throwIfMissing();
        return new GoalChoice(goalWeightKg, pace);
    }
}
