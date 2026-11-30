package com.pftapp.domain.onboarding;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static com.pftapp.domain.onboarding.OnboardingFixtures.PLAN_DATE;
import static com.pftapp.domain.onboarding.OnboardingFixtures.allStepsAnswered;
import static org.assertj.core.api.Assertions.assertThat;

class AnswersTest {

    @Test
    @DisplayName("PRF-00f, GYM-01g: completing the questionnaire sets the plan date and the plan start")
    void firstCompletion() {
        Answers completed = allStepsAnswered().completedOn(PLAN_DATE);

        assertThat(completed.planDate()).contains(PLAN_DATE);
        assertThat(completed.planStart()).contains(PLAN_DATE);
    }

    @Test
    @DisplayName("PRF-05b, GYM-01g: a profile edit moves the plan date but keeps the plan start")
    void profileEdit() {
        LocalDate edited = PLAN_DATE.plusWeeks(3);

        Answers completed = allStepsAnswered().completedOn(PLAN_DATE).completedOn(edited);

        assertThat(completed.planDate()).contains(edited);
        assertThat(completed.planStart()).contains(PLAN_DATE);
    }
}
