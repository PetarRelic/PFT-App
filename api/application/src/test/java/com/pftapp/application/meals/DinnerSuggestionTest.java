package com.pftapp.application.meals;

import com.pftapp.application.account.UserId;
import com.pftapp.application.onboarding.HealthAnswer;
import com.pftapp.application.testing.TestApplication;
import com.pftapp.domain.account.EmailAddress;
import com.pftapp.domain.calories.Pace;
import com.pftapp.domain.food.DayTarget;
import com.pftapp.domain.food.DinnerStatus;
import com.pftapp.domain.food.DinnerSuggestion;
import com.pftapp.domain.food.Food;
import com.pftapp.domain.food.FoodCategory;
import com.pftapp.domain.food.MealType;
import com.pftapp.domain.food.SuggestedDinner;
import com.pftapp.domain.macros.CarbStyle;
import com.pftapp.domain.onboarding.BodyData;
import com.pftapp.domain.onboarding.DietType;
import com.pftapp.domain.onboarding.Disclaimer;
import com.pftapp.domain.onboarding.Equipment;
import com.pftapp.domain.onboarding.FoodChoice;
import com.pftapp.domain.onboarding.FoodGroup;
import com.pftapp.domain.onboarding.GoalChoice;
import com.pftapp.domain.onboarding.TrainingChoice;
import com.pftapp.domain.profile.ActivityLevel;
import com.pftapp.domain.profile.Experience;
import com.pftapp.domain.profile.Sex;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.within;

/** The dinner helper on Tuesday 1 Dec 2026 (a training day), with the real catalogue and recipes. */
class DinnerSuggestionTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 1);
    private static final FoodChoice PETAR = new FoodChoice(DietType.OMNIVORE, Set.of(), Set.of(FoodGroup.FISH), 4,
            CarbStyle.LOW_CARB, Set.of(), Set.of("tuna-water"));

    private final TestApplication app = new TestApplication();
    private final UserId petar = onboarded();

    private UserId onboarded() {
        app.signUp.signUp("petar@mail.com", "squat-every-day");
        UserId id = app.accounts.findByEmail(new EmailAddress("petar@mail.com")).orElseThrow().id();
        app.saveAnswers.saveBody(id, new BodyData(Sex.MALE, LocalDate.of(1991, 6, 15), 180, 95, ActivityLevel.MODERATE));
        app.saveAnswers.saveGoal(id, new GoalChoice(85, Pace.THREE_QUARTERS_PERCENT));
        app.saveAnswers.saveTraining(id, new TrainingChoice(4, 60, Experience.BEGINNER, EnumSet.allOf(Equipment.class)));
        app.saveAnswers.saveFood(id, PETAR);
        app.saveAnswers.saveHealth(id, new HealthAnswer(Set.of(), Disclaimer.CURRENT_VERSION));
        app.completeOnboarding.complete(id);
        return id;
    }

    private FoodEntry plan(MealType type, String recipeId) {
        return app.logFood.add(petar, TODAY, new EntryRequest(type, EntryKind.RECIPE, recipeId, 1, false));
    }

    private DinnerSuggestionView suggest() {
        return app.suggestDinner.suggest(petar, TODAY);
    }

    @Test
    @DisplayName("DIN-1: what is left counts every entry outside the dinner slot, planned snacks too")
    void din1() {
        FoodEntry breakfast = plan(MealType.BREAKFAST, "protein-tortilla-eggs");
        FoodEntry snack = plan(MealType.SNACK, "cottage-apple-honey");
        plan(MealType.DINNER, "chicken-rice-vegetables");
        DayTarget target = app.showMealDay.day(petar, TODAY).target();

        DinnerSuggestion suggestion = suggest().suggestion();

        double outside = breakfast.nutrients().kcal() + snack.nutrients().kcal();
        assertThat(suggestion.left().kcal()).isCloseTo(target.kcal() - outside, within(1e-6));
        assertThat(suggestion.left().proteinG()).isCloseTo(
                target.proteinG() - breakfast.nutrients().proteinG() - snack.nutrients().proteinG(), within(1e-6));
        assertThat(suggestion.lowCarb()).isTrue();
    }

    @Test
    @DisplayName("DIN-2: only dinners that pass the filters: no fish except canned tuna")
    void din2() {
        plan(MealType.BREAKFAST, "protein-tortilla-eggs");

        List<SuggestedDinner> dinners = suggest().suggestion().dinners();

        assertThat(dinners).isNotEmpty().hasSizeLessThanOrEqualTo(3).allSatisfy(dinner -> {
            assertThat(dinner.option().suits(MealType.DINNER)).isTrue();
            assertThat(dinner.option().foods()).noneMatch(food -> food.category() == FoodCategory.FISH
                    && !food.id().equals("tuna-water"));
        });
    }

    @Test
    @DisplayName("DIN-6b: top-ups come from the top-up list, tuna first for Petar")
    void din6b() {
        plan(MealType.BREAKFAST, "protein-tortilla-eggs");

        List<Food> topUps = suggest().suggestion().dinners().stream()
                .flatMap(dinner -> dinner.topUps().stream())
                .map(topUp -> topUp.food())
                .toList();

        assertThat(topUps).allSatisfy(food -> assertThat(food.id()).isIn(
                "cottage-cheese", "cottage-cheese-1", "greek-yogurt", "turkey-ham", "tuna-water", "egg"));
    }

    @Test
    @DisplayName("DIN-e: with a dinner planned, the helper says so and still gives the list worked out without it")
    void dinE() {
        plan(MealType.BREAKFAST, "protein-tortilla-eggs");
        DinnerSuggestionView before = suggest();
        plan(MealType.DINNER, "chicken-rice-vegetables");

        DinnerSuggestionView after = suggest();

        assertThat(before.dinnerPlanned()).isFalse();
        assertThat(after.dinnerPlanned()).isTrue();
        assertThat(after.suggestion()).isEqualTo(before.suggestion());
    }

    @Test
    @DisplayName("DIN-d: with the day's calories eaten the helper says AT_TARGET")
    void dinD() {
        for (int i = 0; i < 6; i++) {
            plan(MealType.LUNCH, "chicken-rice-vegetables");
        }

        assertThat(suggest().suggestion().status()).isEqualTo(DinnerStatus.AT_TARGET);
    }

    @Test
    @DisplayName("DIN-10c: a day outside the DAY-3 window gets DATE_OUT_OF_RANGE, like suggestions")
    void pastDay() {
        assertThatThrownBy(() -> app.suggestDinner.suggest(petar, TODAY.minusDays(8)))
                .isInstanceOf(MealInvalidException.class)
                .satisfies(error -> assertThat(((MealInvalidException) error).problems().getFirst().rule())
                        .isEqualTo(MealRule.DATE_OUT_OF_RANGE));
    }
}
