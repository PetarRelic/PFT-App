package com.pftapp.application.testing;

import com.pftapp.application.account.UserId;
import com.pftapp.application.onboarding.HealthAnswer;
import com.pftapp.domain.account.EmailAddress;
import com.pftapp.domain.calories.Pace;
import com.pftapp.domain.macros.CarbStyle;
import com.pftapp.domain.onboarding.BodyData;
import com.pftapp.domain.onboarding.DietType;
import com.pftapp.domain.onboarding.Disclaimer;
import com.pftapp.domain.onboarding.Equipment;
import com.pftapp.domain.onboarding.FoodChoice;
import com.pftapp.domain.onboarding.GoalChoice;
import com.pftapp.domain.onboarding.TrainingChoice;
import com.pftapp.domain.profile.ActivityLevel;
import com.pftapp.domain.profile.Experience;
import com.pftapp.domain.profile.Sex;

import java.time.LocalDate;
import java.util.EnumSet;
import java.util.Set;

/** Users who finished the questionnaire, for use-case tests that need one. */
public final class TestUsers {

    private TestUsers() {
    }

    /** A man of 95 kg who trains 4 days a week and eats everything. */
    public static UserId onboarded(TestApplication app, String email) {
        app.signUp.signUp(email, "squat-every-day");
        UserId id = app.accounts.findByEmail(new EmailAddress(email)).orElseThrow().id();
        app.saveAnswers.saveBody(id, new BodyData(Sex.MALE, LocalDate.of(1991, 6, 15), 180, 95, ActivityLevel.MODERATE));
        app.saveAnswers.saveGoal(id, new GoalChoice(85, Pace.THREE_QUARTERS_PERCENT));
        app.saveAnswers.saveTraining(id, new TrainingChoice(4, 60, Experience.BEGINNER, EnumSet.allOf(Equipment.class)));
        app.saveAnswers.saveFood(id, new FoodChoice(DietType.OMNIVORE, Set.of(), Set.of(), 4, CarbStyle.BALANCED));
        app.saveAnswers.saveHealth(id, new HealthAnswer(Set.of(), Disclaimer.CURRENT_VERSION));
        app.completeOnboarding.complete(id);
        return id;
    }
}
