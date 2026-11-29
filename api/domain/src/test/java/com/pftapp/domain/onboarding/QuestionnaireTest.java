package com.pftapp.domain.onboarding;

import com.pftapp.domain.calories.Pace;
import com.pftapp.domain.macros.CarbStyle;
import com.pftapp.domain.profile.ActivityLevel;
import com.pftapp.domain.profile.Experience;
import com.pftapp.domain.profile.HealthCondition;
import com.pftapp.domain.profile.ProfileField;
import com.pftapp.domain.profile.Sex;
import com.pftapp.domain.profile.ValidationError;
import com.pftapp.domain.profile.ValidationErrorCode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.Set;

import static com.pftapp.domain.onboarding.OnboardingFixtures.ACCEPTED_AT;
import static com.pftapp.domain.onboarding.OnboardingFixtures.PLAN_DATE;
import static com.pftapp.domain.onboarding.OnboardingFixtures.allStepsAnswered;
import static com.pftapp.domain.onboarding.OnboardingFixtures.balancedFourMeals;
import static com.pftapp.domain.onboarding.OnboardingFixtures.calABody;
import static com.pftapp.domain.onboarding.OnboardingFixtures.calAGoal;
import static com.pftapp.domain.onboarding.OnboardingFixtures.fourGymDays;
import static com.pftapp.domain.onboarding.OnboardingFixtures.withCondition;
import static com.pftapp.domain.profile.ValidationError.outOfRange;
import static org.assertj.core.api.Assertions.assertThat;

class QuestionnaireTest {

    private final Questionnaire questionnaire = new Questionnaire();

    @Test
    @DisplayName("PRF-00b: a new account starts at the body data step")
    void startsWithBody() {
        assertThat(questionnaire.nextStep(Answers.empty(), PLAN_DATE)).isEqualTo(OnboardingStep.BODY);
    }

    @Test
    @DisplayName("PRF-00c: the next step is the first unanswered one")
    void continuesAtFirstUnansweredStep() {
        Answers answers = Answers.empty().withBody(calABody()).withGoal(calAGoal()).withTraining(fourGymDays());

        assertThat(questionnaire.nextStep(answers, PLAN_DATE)).isEqualTo(OnboardingStep.FOOD);
    }

    @Test
    @DisplayName("PRF-00b: with every step answered, the next step is the summary")
    void endsAtSummary() {
        assertThat(questionnaire.nextStep(allStepsAnswered(), PLAN_DATE)).isEqualTo(OnboardingStep.SUMMARY);
    }

    @Test
    @DisplayName("PRF-00d: a step made invalid by a changed earlier answer must be answered again")
    void invalidLaterStepIsNext() {
        Answers answers = allStepsAnswered().withBody(bodyWithWeight(84));

        assertThat(questionnaire.nextStep(answers, PLAN_DATE)).isEqualTo(OnboardingStep.GOAL);
    }

    @Test
    @DisplayName("PRF-06d: an older accepted disclaimer sends the user back to the health step")
    void olderDisclaimerNeedsAcceptingAgain() {
        Answers answers = allStepsAnswered().withHealth(new HealthChoice(Set.of(), Disclaimer.CURRENT_VERSION - 1, ACCEPTED_AT));

        assertThat(questionnaire.nextStep(answers, PLAN_DATE)).isEqualTo(OnboardingStep.HEALTH);
    }

    @Test
    @DisplayName("PRF-01a: valid body data has no errors")
    void validBody() {
        assertThat(questionnaire.errorsFor(Answers.empty().withBody(calABody()), OnboardingStep.BODY, PLAN_DATE)).isEmpty();
    }

    @Test
    @DisplayName("PRF-01b, ONB-2: every wrong body field is reported together")
    void allBodyErrorsTogether() {
        BodyData body = new BodyData(Sex.MALE, LocalDate.of(1940, 1, 1), 99, 301, ActivityLevel.LIGHT);

        assertThat(questionnaire.errorsFor(Answers.empty().withBody(body), OnboardingStep.BODY, PLAN_DATE))
                .containsExactlyInAnyOrder(outOfRange(ProfileField.AGE), outOfRange(ProfileField.HEIGHT_CM),
                        outOfRange(ProfileField.WEIGHT_KG));
    }

    @Test
    @DisplayName("PRF-01c: a user who turns 18 tomorrow is refused as UNDERAGE")
    void underageByBirthDate() {
        BodyData body = new BodyData(Sex.FEMALE, PLAN_DATE.minusYears(18).plusDays(1), 165, 70, ActivityLevel.LIGHT);

        assertThat(questionnaire.errorsFor(Answers.empty().withBody(body), OnboardingStep.BODY, PLAN_DATE))
                .containsExactly(ValidationError.of(ValidationErrorCode.UNDERAGE));
    }

    @Test
    @DisplayName("PRF-01c: a user who turns 18 today is accepted")
    void eighteenToday() {
        BodyData body = new BodyData(Sex.FEMALE, PLAN_DATE.minusYears(18), 165, 70, ActivityLevel.LIGHT);

        assertThat(questionnaire.errorsFor(Answers.empty().withBody(body), OnboardingStep.BODY, PLAN_DATE)).isEmpty();
    }

    @Test
    @DisplayName("PRF-01d: a BMI under 18.5 is refused as UNDERWEIGHT")
    void underweight() {
        assertThat(questionnaire.errorsFor(Answers.empty().withBody(bodyWithWeight(59)), OnboardingStep.BODY, PLAN_DATE))
                .containsExactly(ValidationError.of(ValidationErrorCode.UNDERWEIGHT));
    }

    @Test
    @DisplayName("PRF-01: body errors do not include goal problems, which belong to step 2")
    void bodyStepIgnoresGoal() {
        Answers answers = allStepsAnswered().withBody(bodyWithWeight(84));

        assertThat(questionnaire.errorsFor(answers, OnboardingStep.BODY, PLAN_DATE)).isEmpty();
    }

    @Test
    @DisplayName("PRF-02b: a goal under BMI 18.5 is refused as GOAL_TOO_LOW")
    void goalTooLow() {
        Answers answers = Answers.empty().withBody(calABody()).withGoal(new GoalChoice(59, Pace.HALF_PERCENT));

        assertThat(questionnaire.errorsFor(answers, OnboardingStep.GOAL, PLAN_DATE))
                .containsExactly(ValidationError.of(ValidationErrorCode.GOAL_TOO_LOW));
    }

    @Test
    @DisplayName("PRF-02c: a goal at the current weight is refused")
    void goalAtCurrentWeight() {
        Answers answers = Answers.empty().withBody(calABody()).withGoal(new GoalChoice(95, Pace.HALF_PERCENT));

        assertThat(questionnaire.errorsFor(answers, OnboardingStep.GOAL, PLAN_DATE))
                .containsExactly(outOfRange(ProfileField.GOAL_WEIGHT_KG));
    }

    @Test
    @DisplayName("PRF-02b: the lowest allowed goal is the weight at BMI 18.5, rounded up to 0.1 kg")
    void lowestGoal() {
        assertThat(questionnaire.lowestGoalWeightKg(calABody())).isEqualTo(60.0);
    }

    @Test
    @DisplayName("PRF-03a: 7 training days and a 25 minute session are both reported")
    void trainingErrors() {
        Answers answers = Answers.empty().withBody(calABody()).withGoal(calAGoal())
                .withTraining(new TrainingChoice(7, 25, Experience.ADVANCED, Set.of()));

        assertThat(questionnaire.errorsFor(answers, OnboardingStep.TRAINING, PLAN_DATE))
                .containsExactlyInAnyOrder(outOfRange(ProfileField.DAYS_PER_WEEK), outOfRange(ProfileField.SESSION_MINUTES));
    }

    @Test
    @DisplayName("PRF-04d: 6 meals a day is OUT_OF_RANGE for mealsPerDay")
    void tooManyMeals() {
        Answers answers = allStepsAnswered()
                .withFood(new FoodChoice(DietType.VEGETARIAN, Set.of(), Set.of(), 6, CarbStyle.LOW_CARB));

        assertThat(questionnaire.errorsFor(answers, OnboardingStep.FOOD, PLAN_DATE))
                .containsExactly(outOfRange(ProfileField.MEALS_PER_DAY));
    }

    @Test
    @DisplayName("PRF-04d: 3 and 5 meals a day are allowed")
    void mealBoundaries() {
        Answers three = allStepsAnswered().withFood(new FoodChoice(DietType.OMNIVORE, Set.of(), Set.of(), 3, CarbStyle.BALANCED));
        Answers five = allStepsAnswered().withFood(new FoodChoice(DietType.OMNIVORE, Set.of(), Set.of(), 5, CarbStyle.BALANCED));

        assertThat(questionnaire.errorsFor(three, OnboardingStep.FOOD, PLAN_DATE)).isEmpty();
        assertThat(questionnaire.errorsFor(five, OnboardingStep.FOOD, PLAN_DATE)).isEmpty();
    }

    @Test
    @DisplayName("PRF-06a: a health condition is refused as NEEDS_PROFESSIONAL")
    void needsProfessional() {
        Answers answers = allStepsAnswered().withHealth(withCondition(HealthCondition.KIDNEY_DISEASE));

        assertThat(questionnaire.errorsFor(answers, OnboardingStep.HEALTH, PLAN_DATE))
                .containsExactly(ValidationError.of(ValidationErrorCode.NEEDS_PROFESSIONAL));
    }

    @Test
    @DisplayName("PRF-06b: accepting an older disclaimer version is refused")
    void disclaimerMustBeCurrent() {
        Answers answers = allStepsAnswered().withHealth(new HealthChoice(Set.of(), 0, ACCEPTED_AT));

        assertThat(questionnaire.errorsFor(answers, OnboardingStep.HEALTH, PLAN_DATE))
                .containsExactly(ValidationError.of(ValidationErrorCode.DISCLAIMER_NOT_ACCEPTED));
    }

    @Test
    @DisplayName("PRF-05c: a complete questionnaire reports errors from every step")
    void allErrors() {
        Answers answers = allStepsAnswered().withBody(bodyWithWeight(84))
                .withFood(new FoodChoice(DietType.OMNIVORE, Set.of(), Set.of(), 2, CarbStyle.BALANCED));

        assertThat(questionnaire.allErrors(answers, PLAN_DATE))
                .containsExactlyInAnyOrder(outOfRange(ProfileField.GOAL_WEIGHT_KG), outOfRange(ProfileField.MEALS_PER_DAY));
    }

    @Test
    @DisplayName("PRF-00b: steps before the summary are answered in order")
    void earlierStepsAnswered() {
        Answers answers = Answers.empty().withBody(calABody()).withGoal(calAGoal());

        assertThat(answers.hasAnsweredStepsBefore(OnboardingStep.TRAINING)).isTrue();
        assertThat(answers.hasAnsweredStepsBefore(OnboardingStep.FOOD)).isFalse();
        assertThat(answers.hasAnsweredStepsBefore(OnboardingStep.BODY)).isTrue();
        assertThat(allStepsAnswered().hasAnsweredStepsBefore(OnboardingStep.SUMMARY)).isTrue();
        assertThat(allStepsAnswered().withFood(balancedFourMeals()).isComplete()).isFalse();
    }

    @Test
    @DisplayName("PRF-00f: completing keeps the plan date")
    void completion() {
        Answers completed = allStepsAnswered().completedOn(PLAN_DATE);

        assertThat(completed.isComplete()).isTrue();
        assertThat(completed.planDate()).contains(PLAN_DATE);
    }

    private static BodyData bodyWithWeight(double weightKg) {
        BodyData body = calABody();
        return new BodyData(body.sex(), body.birthDate(), body.heightCm(), weightKg, body.activityLevel());
    }
}
