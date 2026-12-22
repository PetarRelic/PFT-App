package com.pftapp.application.privacy;

import com.pftapp.application.account.AccountNotFoundException;
import com.pftapp.application.account.UserId;
import com.pftapp.application.meals.DayKind;
import com.pftapp.application.meals.EntryKind;
import com.pftapp.application.meals.EntryRequest;
import com.pftapp.application.meals.IngredientRequest;
import com.pftapp.application.meals.MyFoodRequest;
import com.pftapp.application.meals.MyMealRequest;
import com.pftapp.application.onboarding.HealthAnswer;
import com.pftapp.application.progress.PlanChange;
import com.pftapp.application.progress.PlanChangeKind;
import com.pftapp.application.stepsync.StepSyncKeyView;
import com.pftapp.application.testing.TestApplication;
import com.pftapp.domain.account.EmailAddress;
import com.pftapp.domain.calories.Pace;
import com.pftapp.domain.food.FoodCategory;
import com.pftapp.domain.food.MealType;
import com.pftapp.domain.food.MyFood;
import com.pftapp.domain.food.MyFoodNutrients;
import com.pftapp.domain.food.MyFoodSource;
import com.pftapp.domain.gym.LoggedExercise;
import com.pftapp.domain.gym.SetResult;
import com.pftapp.domain.gym.Workout;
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
import com.pftapp.domain.progress.DayLog;
import com.pftapp.domain.progress.Sleep;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.EnumSet;
import java.util.List;
import java.util.Optional;
import java.util.OptionalDouble;
import java.util.OptionalInt;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** PRIV-01: download my data, on Tuesday 1 Dec 2026. */
class ExportUserDataTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 1);
    private static final String EMAIL = "petar@mail.com";

    private final TestApplication app = new TestApplication();

    @Test
    @DisplayName("PRIV-01c: the export holds the account, answers, targets and everything logged")
    void exportsEverything() {
        UserId user = onboarded(EMAIL);
        app.exercises.createOwn(user, "Sled push", false);
        app.followPlan.set(user, false);
        Workout workout = app.logWorkout.save(user, ownWorkout());
        app.logDay.save(user, new DayLog(TODAY, OptionalDouble.of(94.2), OptionalDouble.of(101), OptionalInt.of(9000),
                Sleep.of(7.5, 4)));
        app.logFood.add(user, TODAY, new EntryRequest(MealType.BREAKFAST, EntryKind.FOOD, "egg", 120, true));
        app.myMeals.add(user, new MyMealRequest("Tortilla breakfast", Set.of(MealType.BREAKFAST),
                List.of(new IngredientRequest("egg", 120))));
        app.mealTemplates.saveFromDay(user, DayKind.TRAINING, TODAY);

        UserDataExport export = app.exportUserData.export(user);

        assertThat(export.account().email()).isEqualTo(EMAIL);
        assertThat(export.account().createdAt()).isEqualTo(TestApplication.START);
        assertThat(export.answers().isComplete()).isTrue();
        assertThat(export.answers().health().orElseThrow().disclaimerVersion()).isEqualTo(Disclaimer.CURRENT_VERSION);
        assertThat(export.targets()).isPresent();
        assertThat(export.trainingSchedule().followPlan()).isFalse();
        assertThat(export.ownExercises()).extracting("name").containsExactly("Sled push");
        assertThat(export.workouts()).containsExactly(workout);
        assertThat(export.dailyLogs()).extracting(DayLog::date).contains(TODAY);
        assertThat(export.dailyLogs()).extracting(DayLog::sleep).contains(Sleep.of(7.5, 4));
        assertThat(export.foodEntries()).extracting("refId").containsExactly("egg");
        assertThat(export.myMeals()).singleElement().satisfies(meal -> {
            assertThat(meal.name()).isEqualTo("Tortilla breakfast");
            assertThat(meal.ingredients()).singleElement().satisfies(ingredient -> {
                assertThat(ingredient.foodId()).isEqualTo("egg");
                assertThat(ingredient.nameEn()).isPresent();
                assertThat(ingredient.grams()).isEqualTo(120);
            });
        });
        assertThat(export.mealTemplates()).extracting("kind").containsExactly(DayKind.TRAINING);
    }

    @Test
    @DisplayName("PRIV-01c: check-in answers and weight updates are in the export")
    void exportsPlanChanges() {
        UserId user = onboarded(EMAIL);
        app.planChanges.save(user, new PlanChange(TODAY.minusDays(1),
                PlanChangeKind.SUGGESTION, -100, 0, OptionalDouble.empty(), true,
                TestApplication.START));

        assertThat(app.exportUserData.export(user).planChanges()).extracting("kcalChange").containsExactly(-100);
    }

    @Test
    @DisplayName("PRIV-01b: the export is dated today in Serbian time")
    void datedToday() {
        UserId user = onboarded(EMAIL);

        UserDataExport export = app.exportUserData.export(user);

        assertThat(export.exportedAt()).isEqualTo(TestApplication.START);
        assertThat(export.date()).isEqualTo(TODAY);
    }

    @Test
    @DisplayName("PRIV-01c: before onboarding is finished there are no targets, and the rest is empty")
    void beforeOnboarding() {
        app.signUp.signUp(EMAIL, "squat-every-day");
        UserId user = idOf(EMAIL);

        UserDataExport export = app.exportUserData.export(user);

        assertThat(export.account().email()).isEqualTo(EMAIL);
        assertThat(export.targets()).isEmpty();
        assertThat(export.workouts()).isEmpty();
        assertThat(export.foodEntries()).isEmpty();
        assertThat(export.trainingSchedule().followPlan()).isTrue();
    }

    @Test
    @DisplayName("PRIV-01j: the step sync key's dates are in the export, never the key or its hash")
    void exportsStepSyncKey() {
        app.signUp.signUp(EMAIL, "squat-every-day");
        UserId user = idOf(EMAIL);
        assertThat(app.exportUserData.export(user).stepSyncKey()).isEmpty();

        app.manageStepSyncKey.create(user);

        assertThat(app.exportUserData.export(user).stepSyncKey())
                .contains(new StepSyncKeyView(TestApplication.START, Optional.empty()));
    }

    @Test
    @DisplayName("PRIV-01k: my foods are in the export with all their fields, and name my meal ingredients")
    void exportsMyFoods() {
        UserId user = onboarded(EMAIL);
        MyFood tortilla = app.myFoods.add(user, new MyFoodRequest("Tortilja", new MyFoodNutrients(250, 32, 12, 3.2,
                OptionalDouble.empty(), OptionalDouble.of(3.2), OptionalDouble.of(7.5), OptionalDouble.of(1.1)),
                OptionalDouble.of(40), Optional.of("8600043003055"), FoodCategory.GRAINS, Set.of(), MyFoodSource.SCAN, false));
        app.myMeals.add(user, new MyMealRequest("Doručak", Set.of(MealType.BREAKFAST),
                List.of(new IngredientRequest(tortilla.foodId(), 60))));

        UserDataExport export = app.exportUserData.export(user);

        assertThat(export.myFoods()).containsExactly(tortilla);
        assertThat(export.myMeals().getFirst().ingredients().getFirst().nameSr()).contains("Tortilja");
    }

    @Test
    @DisplayName("PRIV-01e: the export holds only the signed-in user's data")
    void onlyMyData() {
        UserId petar = onboarded(EMAIL);
        UserId friend = onboarded("friend@mail.com");
        app.logFood.add(friend, TODAY, new EntryRequest(MealType.LUNCH, EntryKind.FOOD, "egg", 100, true));
        app.exercises.createOwn(friend, "Farmer walk", false);

        UserDataExport export = app.exportUserData.export(petar);

        assertThat(export.account().email()).isEqualTo(EMAIL);
        assertThat(export.foodEntries()).isEmpty();
        assertThat(export.ownExercises()).isEmpty();
    }

    @Test
    @DisplayName("PRIV-01: an unknown account has nothing to export")
    void unknownAccount() {
        assertThatThrownBy(() -> app.exportUserData.export(new UserId(UUID.randomUUID())))
                .isInstanceOf(AccountNotFoundException.class);
    }

    private UserId onboarded(String email) {
        app.signUp.signUp(email, "squat-every-day");
        UserId id = idOf(email);
        app.saveAnswers.saveBody(id, new BodyData(Sex.MALE, LocalDate.of(1991, 6, 15), 180, 95, ActivityLevel.MODERATE));
        app.saveAnswers.saveGoal(id, new GoalChoice(85, Pace.THREE_QUARTERS_PERCENT));
        app.saveAnswers.saveTraining(id, new TrainingChoice(4, 60, Experience.BEGINNER, EnumSet.allOf(Equipment.class)));
        app.saveAnswers.saveFood(id, new FoodChoice(DietType.OMNIVORE, Set.of(), Set.of(), 4, CarbStyle.BALANCED));
        app.saveAnswers.saveHealth(id, new HealthAnswer(Set.of(), Disclaimer.CURRENT_VERSION));
        app.completeOnboarding.complete(id);
        return id;
    }

    private UserId idOf(String email) {
        return app.accounts.findByEmail(new EmailAddress(email)).orElseThrow().id();
    }

    private static Workout ownWorkout() {
        LoggedExercise squat = new LoggedExercise("barbell-back-squat", Optional.empty(), false, OptionalInt.empty(),
                List.of(SetResult.of(80, 8), SetResult.of(80, 8)));
        return new Workout(UUID.randomUUID(), TODAY, Optional.empty(), TestApplication.START, false, false, List.of(squat));
    }
}
