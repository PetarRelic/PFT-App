package com.pftapp.application.onboarding;

import com.pftapp.application.account.AccountNotFoundException;
import com.pftapp.application.account.AccountView;
import com.pftapp.application.account.UserId;
import com.pftapp.application.testing.TestApplication;
import com.pftapp.domain.account.EmailAddress;
import com.pftapp.domain.calories.Pace;
import com.pftapp.domain.macros.CarbStyle;
import com.pftapp.domain.onboarding.Answers;
import com.pftapp.domain.onboarding.BodyData;
import com.pftapp.domain.onboarding.DietType;
import com.pftapp.domain.onboarding.Disclaimer;
import com.pftapp.domain.onboarding.Equipment;
import com.pftapp.domain.onboarding.FoodChoice;
import com.pftapp.domain.onboarding.GoalChoice;
import com.pftapp.domain.onboarding.OnboardingStep;
import com.pftapp.domain.onboarding.PlanTargets;
import com.pftapp.domain.onboarding.TrainingChoice;
import com.pftapp.domain.profile.ActivityLevel;
import com.pftapp.domain.profile.Experience;
import com.pftapp.domain.profile.HealthCondition;
import com.pftapp.domain.profile.ProfileField;
import com.pftapp.domain.profile.Sex;
import com.pftapp.domain.profile.ValidationError;
import com.pftapp.domain.profile.ValidationErrorCode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.LocalDate;
import java.util.EnumSet;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class OnboardingTest {

    private static final BodyData CAL_A_BODY = new BodyData(Sex.MALE, LocalDate.of(1991, 6, 15), 180, 95, ActivityLevel.MODERATE);
    private static final GoalChoice CAL_A_GOAL = new GoalChoice(85, Pace.THREE_QUARTERS_PERCENT);
    private static final TrainingChoice FOUR_DAYS = new TrainingChoice(4, 60, Experience.BEGINNER, EnumSet.allOf(Equipment.class));
    private static final FoodChoice BALANCED = new FoodChoice(DietType.OMNIVORE, Set.of(), Set.of(), 4, CarbStyle.BALANCED);
    private static final HealthAnswer HEALTHY = new HealthAnswer(Set.of(), Disclaimer.CURRENT_VERSION);

    private final TestApplication app = new TestApplication();
    private UserId user;

    @BeforeEach
    void signUp() {
        app.signUp.signUp("petar@mail.com", "squat-every-day");
        user = app.accounts.findByEmail(new EmailAddress("petar@mail.com")).orElseThrow().id();
    }

    @Test
    @DisplayName("PRF-00a, ACC-01a: a new account must start the questionnaire at step 1")
    void newAccountStartsAtBody() {
        AccountView account = app.getAccount.get(user);

        assertThat(account.email()).isEqualTo("petar@mail.com");
        assertThat(account.nextStep()).isEqualTo(OnboardingStep.BODY);
        assertThat(account.complete()).isFalse();
        assertThat(account.acceptedDisclaimerVersion()).isEmpty();
        assertThat(account.currentDisclaimerVersion()).isEqualTo(Disclaimer.CURRENT_VERSION);
    }

    @Test
    @DisplayName("PRF-00c: saved steps are kept and the next step is the first unanswered one")
    void keepsAnswers() {
        app.saveAnswers.saveBody(user, CAL_A_BODY);
        app.saveAnswers.saveGoal(user, CAL_A_GOAL);

        assertThat(app.getAccount.get(user).nextStep()).isEqualTo(OnboardingStep.TRAINING);
        assertThat(app.saveAnswers.load(user).body()).contains(CAL_A_BODY);
    }

    @Test
    @DisplayName("ONB-1: a step with a broken rule is refused and nothing is saved")
    void refusesInvalidStep() {
        BodyData tooShort = new BodyData(Sex.MALE, LocalDate.of(1991, 6, 15), 99, 95, ActivityLevel.MODERATE);

        assertThatThrownBy(() -> app.saveAnswers.saveBody(user, tooShort))
                .isInstanceOfSatisfying(RuleViolationException.class, error -> assertThat(error.errors())
                        .containsExactly(ValidationError.outOfRange(ProfileField.HEIGHT_CM)));
        assertThat(app.saveAnswers.load(user).body()).isEmpty();
    }

    @Test
    @DisplayName("PRF-01c: an under-18 birth date is refused as UNDERAGE")
    void underage() {
        BodyData seventeen = new BodyData(Sex.FEMALE, LocalDate.of(2009, 12, 2), 165, 70, ActivityLevel.LIGHT);

        assertThatThrownBy(() -> app.saveAnswers.saveBody(user, seventeen))
                .isInstanceOfSatisfying(RuleViolationException.class, error -> assertThat(error.errors())
                        .containsExactly(ValidationError.of(ValidationErrorCode.UNDERAGE)));
    }

    @Test
    @DisplayName("PRF-00b: a step cannot be saved before the steps in front of it")
    void stepsInOrder() {
        assertThatThrownBy(() -> app.saveAnswers.saveGoal(user, CAL_A_GOAL))
                .isInstanceOfSatisfying(StepMissingException.class,
                        error -> assertThat(error.missingStep()).isEqualTo(OnboardingStep.BODY));
    }

    @Test
    @DisplayName("PRF-02b: a goal under BMI 18.5 reports the lowest goal allowed")
    void lowestGoal() {
        app.saveAnswers.saveBody(user, CAL_A_BODY);

        assertThatThrownBy(() -> app.saveAnswers.saveGoal(user, new GoalChoice(55, Pace.HALF_PERCENT)))
                .isInstanceOfSatisfying(RuleViolationException.class,
                        error -> assertThat(error.lowestGoalWeightKg()).hasValue(60.0));
    }

    @Test
    @DisplayName("PRF-02a: the preview shows the target and goal date without saving the goal")
    void preview() {
        app.saveAnswers.saveBody(user, CAL_A_BODY);

        PlanTargets targets = app.showTargets.preview(user, CAL_A_GOAL);

        assertThat(targets.targetKcal()).isEqualTo(2210);
        assertThat(targets.goalDate()).contains(LocalDate.of(2027, 3, 16));
        assertThat(app.saveAnswers.load(user).goal()).isEmpty();
    }

    @Test
    @DisplayName("PRF-02a: a preview with a goal that breaks a rule is refused")
    void previewChecksRules() {
        app.saveAnswers.saveBody(user, CAL_A_BODY);

        assertThatThrownBy(() -> app.showTargets.preview(user, new GoalChoice(96, Pace.HALF_PERCENT)))
                .isInstanceOf(RuleViolationException.class);
    }

    @Test
    @DisplayName("PRF-06b: the disclaimer acceptance is saved with the time it happened")
    void savesDisclaimerTime() {
        answerAllSteps();

        assertThat(app.saveAnswers.load(user).health().orElseThrow().acceptedAt()).isEqualTo(TestApplication.START);
        assertThat(app.getAccount.get(user).acceptedDisclaimerVersion()).hasValue(Disclaimer.CURRENT_VERSION);
    }

    @Test
    @DisplayName("PRF-06a: a health condition is refused as NEEDS_PROFESSIONAL")
    void healthCondition() {
        app.saveAnswers.saveBody(user, CAL_A_BODY);
        app.saveAnswers.saveGoal(user, CAL_A_GOAL);
        app.saveAnswers.saveTraining(user, FOUR_DAYS);
        app.saveAnswers.saveFood(user, BALANCED);

        assertThatThrownBy(() -> app.saveAnswers.saveHealth(user, new HealthAnswer(Set.of(HealthCondition.PREGNANCY), 1)))
                .isInstanceOfSatisfying(RuleViolationException.class, error -> assertThat(error.errors())
                        .containsExactly(ValidationError.of(ValidationErrorCode.NEEDS_PROFESSIONAL)));
    }

    @Test
    @DisplayName("PRF-00e, PRF-00f: Create my plan completes the questionnaire and keeps the plan date")
    void completes() {
        answerAllSteps();

        PlanTargets targets = app.completeOnboarding.complete(user);

        assertThat(targets.targetKcal()).isEqualTo(2210);
        assertThat(targets.goalDate()).contains(LocalDate.of(2027, 3, 16));
        assertThat(app.getAccount.get(user).complete()).isTrue();
        app.clock.advance(Duration.ofDays(5));
        assertThat(app.showTargets.current(user).goalDate()).contains(LocalDate.of(2027, 3, 16));
    }

    @Test
    @DisplayName("PRF-00f: Create my plan needs every step first")
    void completeNeedsAllSteps() {
        app.saveAnswers.saveBody(user, CAL_A_BODY);

        assertThatThrownBy(() -> app.completeOnboarding.complete(user))
                .isInstanceOfSatisfying(StepMissingException.class,
                        error -> assertThat(error.missingStep()).isEqualTo(OnboardingStep.GOAL));
    }

    @Test
    @DisplayName("PRF-00e: the summary targets before completion count from today")
    void summaryBeforeCompletion() {
        answerAllSteps();

        assertThat(app.showTargets.current(user).goalDate()).contains(LocalDate.of(2027, 3, 16));
    }

    @Test
    @DisplayName("PRF-05b: a profile edit after completion recalculates from the day of the edit")
    void editRecalculates() {
        answerAllSteps();
        app.completeOnboarding.complete(user);
        app.clock.advance(Duration.ofDays(10));

        app.saveAnswers.saveBody(user, new BodyData(Sex.MALE, LocalDate.of(1991, 6, 15), 180, 93, ActivityLevel.MODERATE));

        Answers answers = app.saveAnswers.load(user);
        assertThat(answers.planDate()).contains(LocalDate.of(2026, 12, 11));
        assertThat(app.showTargets.current(user).targetKcal()).isNotEqualTo(2210);
    }

    @Test
    @DisplayName("PRF-05c: after completion, a change that breaks another step is refused")
    void editChecksEveryStep() {
        answerAllSteps();
        app.completeOnboarding.complete(user);

        assertThatThrownBy(() -> app.saveAnswers.saveBody(user,
                new BodyData(Sex.MALE, LocalDate.of(1991, 6, 15), 180, 84, ActivityLevel.MODERATE)))
                .isInstanceOfSatisfying(RuleViolationException.class, error -> assertThat(error.errors())
                        .containsExactly(ValidationError.outOfRange(ProfileField.GOAL_WEIGHT_KG)));
    }

    @Test
    @DisplayName("PRF-00d: during the questionnaire, an earlier step can change and the later step is asked again")
    void backAndChange() {
        app.saveAnswers.saveBody(user, CAL_A_BODY);
        app.saveAnswers.saveGoal(user, CAL_A_GOAL);

        app.saveAnswers.saveBody(user, new BodyData(Sex.MALE, LocalDate.of(1991, 6, 15), 180, 84, ActivityLevel.MODERATE));

        assertThat(app.getAccount.get(user).nextStep()).isEqualTo(OnboardingStep.GOAL);
    }

    @Test
    @DisplayName("AUT-5: an unknown account cannot save answers")
    void unknownAccount() {
        UserId stranger = new UserId(UUID.randomUUID());

        assertThatThrownBy(() -> app.saveAnswers.saveBody(stranger, CAL_A_BODY)).isInstanceOf(AccountNotFoundException.class);
        assertThatThrownBy(() -> app.showTargets.current(stranger)).isInstanceOf(AccountNotFoundException.class);
        assertThatThrownBy(() -> app.completeOnboarding.complete(stranger)).isInstanceOf(AccountNotFoundException.class);
    }

    private void answerAllSteps() {
        app.saveAnswers.saveBody(user, CAL_A_BODY);
        app.saveAnswers.saveGoal(user, CAL_A_GOAL);
        app.saveAnswers.saveTraining(user, FOUR_DAYS);
        app.saveAnswers.saveFood(user, BALANCED);
        app.saveAnswers.saveHealth(user, HEALTHY);
    }
}
