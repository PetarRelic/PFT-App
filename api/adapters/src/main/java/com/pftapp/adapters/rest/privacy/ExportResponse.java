package com.pftapp.adapters.rest.privacy;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.pftapp.adapters.rest.gym.WorkoutResponse;
import com.pftapp.adapters.rest.meals.FoodEntryResponse;
import com.pftapp.adapters.rest.meals.MealTemplateResponse;
import com.pftapp.adapters.rest.meals.MyFoodResponse;
import com.pftapp.adapters.rest.profile.BodyDto;
import com.pftapp.adapters.rest.profile.FoodDto;
import com.pftapp.adapters.rest.profile.GoalDto;
import com.pftapp.adapters.rest.profile.TargetsResponse;
import com.pftapp.adapters.rest.profile.TrainingDto;
import com.pftapp.adapters.rest.progress.DayLogResponse;
import com.pftapp.application.account.GrantedEntitlement;
import com.pftapp.application.gym.OwnExercise;
import com.pftapp.application.gym.TrainingSchedule;
import com.pftapp.application.privacy.AccountData;
import com.pftapp.application.privacy.ExportedIngredient;
import com.pftapp.application.privacy.ExportedMyMeal;
import com.pftapp.application.privacy.UserDataExport;
import com.pftapp.application.progress.PlanChange;
import com.pftapp.application.progress.PlanChangeKind;
import com.pftapp.application.stepsync.StepSyncKeyView;
import com.pftapp.domain.food.MealType;
import com.pftapp.domain.onboarding.Answers;
import com.pftapp.domain.onboarding.HealthChoice;
import com.pftapp.domain.profile.HealthCondition;

import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;

/**
 * PRIV-01c, PRIV-01g: the downloaded file. Sections reuse the API's own shapes where one exists, so values read
 * the same as in the app's requests. Bump {@link #FORMAT_VERSION} when a field changes meaning or is removed.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ExportResponse(
        int formatVersion,
        Instant exportedAt,
        AccountData account,
        Profile profile,
        TargetsResponse targets,
        Schedule trainingSchedule,
        List<OwnExerciseEntry> ownExercises,
        List<WorkoutResponse> workouts,
        List<DayLogResponse> dailyLogs,
        List<PlanChangeEntry> planChanges,
        List<FoodEntryResponse> foodEntries,
        List<MyFoodResponse> myFoods,
        List<MyMealEntry> myMeals,
        List<MealTemplateResponse> mealTemplates,
        StepSyncKeyEntry stepSyncKey,
        List<GrantedEntitlement> entitlements) {

    static final int FORMAT_VERSION = 1;

    static ExportResponse from(UserDataExport export) {
        return new ExportResponse(
                FORMAT_VERSION,
                export.exportedAt(),
                export.account(),
                Profile.from(export.answers()),
                export.targets().map(TargetsResponse::from).orElse(null),
                Schedule.from(export.trainingSchedule()),
                export.ownExercises().stream().map(OwnExerciseEntry::from).toList(),
                export.workouts().stream().map(WorkoutResponse::from).toList(),
                export.dailyLogs().stream().map(DayLogResponse::from).toList(),
                export.planChanges().stream().map(PlanChangeEntry::from).toList(),
                export.foodEntries().stream().map(FoodEntryResponse::from).toList(),
                export.myFoods().stream().map(MyFoodResponse::from).toList(),
                export.myMeals().stream().map(MyMealEntry::from).toList(),
                export.mealTemplates().stream().map(MealTemplateResponse::from).toList(),
                export.stepSyncKey().map(StepSyncKeyEntry::from).orElse(null),
                export.entitlements());
    }

    /** PRIV-01j: when my step sync key was made and last used, never the key or its hash. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    record StepSyncKeyEntry(Instant createdAt, Instant lastUsedAt) {

        static StepSyncKeyEntry from(StepSyncKeyView key) {
            return new StepSyncKeyEntry(key.createdAt(), key.lastUsedAt().orElse(null));
        }
    }

    /** Every onboarding answer; a step not answered yet is left out. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    record Profile(BodyDto body, GoalDto goal, TrainingDto training, FoodDto food, Health health, LocalDate planDate,
                   LocalDate planStart) {

        static Profile from(Answers answers) {
            return new Profile(
                    answers.body().map(BodyDto::from).orElse(null),
                    answers.goal().map(GoalDto::from).orElse(null),
                    answers.training().map(TrainingDto::from).orElse(null),
                    answers.food().map(FoodDto::from).orElse(null),
                    answers.health().map(Health::from).orElse(null),
                    answers.planDate().orElse(null),
                    answers.planStart().orElse(null));
        }
    }

    record Health(Set<HealthCondition> conditions, int disclaimerVersion, Instant disclaimerAcceptedAt) {

        static Health from(HealthChoice health) {
            return new Health(new TreeSet<>(health.conditions()), health.disclaimerVersion(), health.acceptedAt());
        }
    }

    record Schedule(List<DayOfWeek> movedDays, boolean followPlan) {

        static Schedule from(TrainingSchedule schedule) {
            return new Schedule(schedule.movedDays(), schedule.followPlan());
        }
    }

    record OwnExerciseEntry(UUID id, String name, boolean bodyweight) {

        static OwnExerciseEntry from(OwnExercise exercise) {
            return new OwnExerciseEntry(exercise.id(), exercise.name(), exercise.bodyweight());
        }
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    record PlanChangeEntry(LocalDate weekStart, PlanChangeKind kind, int kcalChange, int stepChange, Double weightKg,
                           boolean accepted, Instant answeredAt) {

        static PlanChangeEntry from(PlanChange change) {
            return new PlanChangeEntry(change.weekStart(), change.kind(), change.kcalChange(), change.stepChange(),
                    change.weightKg().isPresent() ? change.weightKg().getAsDouble() : null, change.accepted(),
                    change.answeredAt());
        }
    }

    record MyMealEntry(String id, String name, Set<MealType> mealTypes, List<Ingredient> ingredients) {

        static MyMealEntry from(ExportedMyMeal meal) {
            return new MyMealEntry(meal.id(), meal.name(), new TreeSet<>(meal.mealTypes()),
                    meal.ingredients().stream().map(Ingredient::from).toList());
        }
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    record Ingredient(String foodId, String nameSr, String nameEn, double grams) {

        static Ingredient from(ExportedIngredient ingredient) {
            return new Ingredient(ingredient.foodId(), ingredient.nameSr().orElse(null),
                    ingredient.nameEn().orElse(null), ingredient.grams());
        }
    }
}
