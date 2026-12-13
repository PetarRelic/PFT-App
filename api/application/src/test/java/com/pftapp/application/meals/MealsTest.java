package com.pftapp.application.meals;

import com.pftapp.application.account.InvalidInputException;
import com.pftapp.application.account.UserId;
import com.pftapp.application.onboarding.HealthAnswer;
import com.pftapp.application.testing.TestApplication;
import com.pftapp.domain.account.EmailAddress;
import com.pftapp.domain.calories.Pace;
import com.pftapp.domain.food.DayTarget;
import com.pftapp.domain.food.IntakeStatus;
import com.pftapp.domain.food.MealType;
import com.pftapp.domain.food.Nutrients;
import com.pftapp.domain.food.SuggestedMeal;
import com.pftapp.domain.food.Suggestions;
import com.pftapp.domain.macros.CarbStyle;
import com.pftapp.domain.onboarding.Allergen;
import com.pftapp.domain.onboarding.BodyData;
import com.pftapp.domain.onboarding.DietType;
import com.pftapp.domain.onboarding.Disclaimer;
import com.pftapp.domain.onboarding.Equipment;
import com.pftapp.domain.onboarding.FoodChoice;
import com.pftapp.domain.onboarding.FoodGroup;
import com.pftapp.domain.onboarding.GoalChoice;
import com.pftapp.domain.onboarding.PlanTargets;
import com.pftapp.domain.onboarding.TrainingChoice;
import com.pftapp.domain.profile.ActivityLevel;
import com.pftapp.domain.profile.Experience;
import com.pftapp.domain.profile.Sex;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.LocalDate;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.within;

/** Meals on Tuesday 1 Dec 2026 for a man of 95 kg who trains 4 days a week (Monday, Tuesday, Thursday, Friday). */
class MealsTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 1);
    private static final FoodChoice BALANCED = new FoodChoice(DietType.OMNIVORE, Set.of(), Set.of(), 4, CarbStyle.BALANCED);
    private static final FoodChoice PETAR = new FoodChoice(DietType.OMNIVORE, Set.of(), Set.of(FoodGroup.FISH), 4,
            CarbStyle.LOW_CARB, Set.of(), Set.of("tuna-water"));

    private final TestApplication app = new TestApplication();

    private UserId onboarded(String email, FoodChoice food) {
        app.signUp.signUp(email, "squat-every-day");
        UserId id = app.accounts.findByEmail(new EmailAddress(email)).orElseThrow().id();
        app.saveAnswers.saveBody(id, new BodyData(Sex.MALE, LocalDate.of(1991, 6, 15), 180, 95, ActivityLevel.MODERATE));
        app.saveAnswers.saveGoal(id, new GoalChoice(85, Pace.THREE_QUARTERS_PERCENT));
        app.saveAnswers.saveTraining(id, new TrainingChoice(4, 60, Experience.BEGINNER, EnumSet.allOf(Equipment.class)));
        app.saveAnswers.saveFood(id, food);
        app.saveAnswers.saveHealth(id, new HealthAnswer(Set.of(), Disclaimer.CURRENT_VERSION));
        app.completeOnboarding.complete(id);
        return id;
    }

    private final UserId user = onboarded("petar@mail.com", BALANCED);

    private FoodEntry plan(UserId who, LocalDate date, MealType type, String recipeId) {
        return app.logFood.add(who, date, new EntryRequest(type, EntryKind.RECIPE, recipeId, 1, false));
    }

    private static List<String> ids(List<SuggestedMeal> meals) {
        return meals.stream().map(meal -> meal.option().id()).toList();
    }

    private static MealRule ruleOf(Throwable error) {
        return ((MealInvalidException) error).problems().getFirst().rule();
    }

    @Test
    @DisplayName("MEAL-02a: an empty day has the day's targets, the 4 slots and no status")
    void meal02a() {
        MealDayView day = app.showMealDay.day(user, TODAY);
        PlanTargets targets = app.showTargets.current(user);

        assertThat(day.dayKind()).isEqualTo(DayKind.TRAINING);
        assertThat(day.target().kcal()).isEqualTo(targets.macros().trainingDay().kcal());
        assertThat(day.target().proteinG()).isEqualTo(targets.macros().trainingDay().proteinG());
        assertThat(day.target().floorKcal()).isEqualTo(1500);
        assertThat(day.slots()).containsExactly(MealType.BREAKFAST, MealType.LUNCH, MealType.DINNER, MealType.SNACK);
        assertThat(day.entries()).isEmpty();
        assertThat(day.intake().status()).isEmpty();
    }

    @Test
    @DisplayName("MEAL-02b: a planned suggestion updates the totals and what is left")
    void meal02b() {
        FoodEntry entry = plan(user, TODAY, MealType.LUNCH, "chicken-rice-vegetables");
        MealDayView day = app.showMealDay.day(user, TODAY);

        double recipeKcal = app.findFoods.recipe("chicken-rice-vegetables").perServing().kcal();
        assertThat(entry.eaten()).isFalse();
        assertThat(entry.nutrients().kcal()).isCloseTo(recipeKcal, within(0.001));
        assertThat(day.entries()).containsExactly(entry);
        assertThat(day.intake().kcal()).isEqualTo((int) Math.round(recipeKcal));
        assertThat(day.intake().kcalLeft()).isEqualTo((int) Math.round(day.target().kcal() - recipeKcal));
        assertThat(day.eaten()).isEqualTo(new EatenTotals(0, 0, 0, 0));
    }

    @Test
    @DisplayName("MEAL-02c: changing the portion scales the kept values; an entry can move or be removed")
    void meal02c() {
        FoodEntry entry = plan(user, TODAY, MealType.LUNCH, "chicken-rice-vegetables");

        FoodEntry changed = app.logFood.change(user, entry.id(), new EntryChange(MealType.DINNER, 1.5, false));

        assertThat(changed.mealType()).isEqualTo(MealType.DINNER);
        assertThat(changed.nutrients().kcal()).isCloseTo(entry.nutrients().kcal() * 1.5, within(0.001));
        app.logFood.delete(user, entry.id());
        assertThat(app.showMealDay.day(user, TODAY).entries()).isEmpty();
    }

    @Test
    @DisplayName("MEAL-03a: tapping Eaten counts the entry as eaten, and it can be undone")
    void meal03a() {
        FoodEntry entry = plan(user, TODAY, MealType.BREAKFAST, "protein-tortilla-eggs");

        app.logFood.change(user, entry.id(), new EntryChange(MealType.BREAKFAST, 1, true));
        MealDayView eaten = app.showMealDay.day(user, TODAY);
        app.logFood.change(user, entry.id(), new EntryChange(MealType.BREAKFAST, 1, false));

        assertThat(eaten.eaten().kcal()).isEqualTo((int) Math.round(entry.nutrients().kcal()));
        assertThat(app.showMealDay.day(user, TODAY).eaten().kcal()).isZero();
    }

    @Test
    @DisplayName("MEAL-03b: a searched food is logged as eaten, scaled to the grams")
    void meal03b() {
        FoodEntry chicken = app.logFood.add(user, TODAY,
                new EntryRequest(MealType.DINNER, EntryKind.FOOD, "chicken-breast", 150, true));

        assertThat(chicken.nutrients().kcal()).isEqualTo(180.0);
        assertThat(chicken.nameEn()).isEqualTo("Chicken breast");
        assertThat(app.showMealDay.day(user, TODAY).eaten().kcal()).isEqualTo(180);
    }

    @Test
    @DisplayName("DAY-2: the day status follows MEAL-5 over planned and eaten entries")
    void day2() {
        plan(user, TODAY, MealType.BREAKFAST, "omelette-cheese-pepper");
        plan(user, TODAY, MealType.LUNCH, "chicken-rice-vegetables");
        plan(user, TODAY, MealType.DINNER, "chicken-skewers-shopska");
        assertThat(app.showMealDay.day(user, TODAY).intake().status()).contains(IntakeStatus.ROOM_LEFT);
    }

    @Test
    @DisplayName("POL-1: below the floor shows ROOM_LEFT until every meal slot has an entry")
    void pol1UnderFloorOnlyWhenComplete() {
        plan(user, TODAY, MealType.LUNCH, "chicken-rice-vegetables");
        assertThat(app.showMealDay.day(user, TODAY).intake().status()).contains(IntakeStatus.ROOM_LEFT);

        smallSnack(TODAY, MealType.BREAKFAST);
        smallSnack(TODAY, MealType.DINNER);
        smallSnack(TODAY, MealType.SNACK);
        assertThat(app.showMealDay.day(user, TODAY).intake().status()).contains(IntakeStatus.UNDER_FLOOR);
    }

    @Test
    @DisplayName("POL-1: a past day below the floor shows UNDER_FLOOR even with empty slots")
    void pol1PastDay() {
        plan(user, TODAY, MealType.LUNCH, "chicken-rice-vegetables");
        app.clock.advance(Duration.ofDays(1));

        assertThat(app.showMealDay.day(user, TODAY).intake().status()).contains(IntakeStatus.UNDER_FLOOR);
    }

    private void smallSnack(LocalDate date, MealType type) {
        app.logFood.add(user, date, new EntryRequest(type, EntryKind.FOOD, "chicken-breast", 50, false));
    }

    @Test
    @DisplayName("DAY-3: dates outside 7 days back and ahead are refused; eaten in the future is refused")
    void day3() {
        assertThatThrownBy(() -> plan(user, TODAY.plusDays(8), MealType.LUNCH, "chicken-rice-vegetables"))
                .satisfies(error -> assertThat(ruleOf(error)).isEqualTo(MealRule.DATE_OUT_OF_RANGE));
        assertThatThrownBy(() -> app.logFood.add(user, TODAY.plusDays(1),
                new EntryRequest(MealType.LUNCH, EntryKind.RECIPE, "chicken-rice-vegetables", 1, true)))
                .satisfies(error -> assertThat(ruleOf(error)).isEqualTo(MealRule.DATE_IN_FUTURE));
        assertThat(plan(user, TODAY.plusDays(7), MealType.LUNCH, "chicken-rice-vegetables")).isNotNull();
    }

    @Test
    @DisplayName("DAY-1: a portion outside 0.5 to 2.0 servings, or grams outside 1 to 2,000, is refused")
    void day1() {
        assertThatThrownBy(() -> app.logFood.add(user, TODAY,
                new EntryRequest(MealType.LUNCH, EntryKind.RECIPE, "chicken-rice-vegetables", 3, false)))
                .satisfies(error -> assertThat(ruleOf(error)).isEqualTo(MealRule.PORTION_OUT_OF_RANGE));
        assertThatThrownBy(() -> app.logFood.add(user, TODAY,
                new EntryRequest(MealType.LUNCH, EntryKind.FOOD, "chicken-breast", 2500, false)))
                .satisfies(error -> assertThat(ruleOf(error)).isEqualTo(MealRule.PORTION_OUT_OF_RANGE));
    }

    @Test
    @DisplayName("DAY-1: an unknown recipe, food or my meal is refused")
    void day1Unknown() {
        assertThatThrownBy(() -> plan(user, TODAY, MealType.LUNCH, "unicorn-stew"))
                .satisfies(error -> assertThat(ruleOf(error)).isEqualTo(MealRule.UNKNOWN_ITEM));
    }

    @Test
    @DisplayName("DAY-4: an entry keeps its values when the my meal it came from changes")
    void day4() {
        MyMealView meal = app.myMeals.add(user, new MyMealRequest("Tortilja", Set.of(MealType.BREAKFAST),
                List.of(new IngredientRequest("protein-tortilla", 60), new IngredientRequest("egg", 100))));
        FoodEntry entry = app.logFood.add(user, TODAY,
                new EntryRequest(MealType.BREAKFAST, EntryKind.MY_MEAL, meal.id(), 1, true));

        app.myMeals.change(user, meal.id(), new MyMealRequest("Tortilja", Set.of(MealType.BREAKFAST),
                List.of(new IngredientRequest("protein-tortilla", 120))));
        app.myMeals.delete(user, meal.id());

        assertThat(app.showMealDay.day(user, TODAY).entries()).singleElement()
                .extracting(FoodEntry::nutrients).isEqualTo(entry.nutrients());
    }

    @Test
    @DisplayName("DAY-5 (MEAL-q): logging a meal with one of my allergens saves it with a warning")
    void day5() {
        UserId lactose = onboarded("lactose@mail.com",
                new FoodChoice(DietType.OMNIVORE, Set.of(Allergen.LACTOSE), Set.of(), 4, CarbStyle.BALANCED));

        FoodEntry entry = plan(lactose, TODAY, MealType.SNACK, "cottage-apple-honey");

        assertThat(entry.allergenWarning()).isTrue();
        assertThat(plan(lactose, TODAY, MealType.LUNCH, "chicken-rice-vegetables").allergenWarning()).isFalse();
    }

    @Test
    @DisplayName("DAY-6: another user's entry cannot be changed or removed")
    void day6() {
        FoodEntry entry = plan(user, TODAY, MealType.LUNCH, "chicken-rice-vegetables");
        UserId other = onboarded("other@mail.com", BALANCED);

        assertThatThrownBy(() -> app.logFood.delete(other, entry.id())).isInstanceOf(MealItemNotFoundException.class);
        assertThatThrownBy(() -> app.logFood.change(other, entry.id(), new EntryChange(MealType.LUNCH, 1, true)))
                .isInstanceOf(MealItemNotFoundException.class);
        assertThatThrownBy(() -> app.logFood.delete(user, UUID.randomUUID())).isInstanceOf(MealItemNotFoundException.class);
    }

    @Test
    @DisplayName("PRF-04g: fish disliked with canned tuna allowed shows the tuna salad and hides hake")
    void prf04g() {
        UserId petar = onboarded("tuna@mail.com", PETAR);

        Suggestions lunch = app.suggestMeals.suggest(petar, TODAY, MealType.LUNCH).suggestions();

        assertThat(ids(lunch.all())).contains("tuna-bean-salad", "tuna-potato-egg-salad")
                .doesNotContain("hake-chard-potatoes", "trout-potatoes");
    }

    @Test
    @DisplayName("PRF-04j: the day lists the foods the filter uses by name")
    void prf04j() {
        UserId petar = onboarded("tuna@mail.com", PETAR);

        FilterSummary filters = app.showMealDay.day(petar, TODAY).filters();

        assertThat(filters.dislikedGroups()).containsExactly(FoodGroup.FISH);
        assertThat(filters.exceptions()).extracting(food -> food.nameEn()).containsExactly("Canned tuna in water");
    }

    @Test
    @DisplayName("SUG-2: a low-carb user gets the training-day or rest-day targets of the gym plan")
    void sug2() {
        UserId petar = onboarded("tuna@mail.com", PETAR);
        PlanTargets targets = app.showTargets.current(petar);

        MealDayView tuesday = app.showMealDay.day(petar, TODAY);
        MealDayView wednesday = app.showMealDay.day(petar, TODAY.plusDays(1));

        assertThat(tuesday.dayKind()).isEqualTo(DayKind.TRAINING);
        assertThat(tuesday.target().kcal()).isEqualTo(targets.macros().trainingDay().kcal());
        assertThat(tuesday.target().lowCarb()).isTrue();
        assertThat(wednesday.dayKind()).isEqualTo(DayKind.REST);
        assertThat(wednesday.target().kcal()).isEqualTo(targets.macros().restDay().kcal());
    }

    @Test
    @DisplayName("SUG-3: an empty day uses the slot budget; once something is planned, fill-up")
    void sug3() {
        Suggestions emptyDay = app.suggestMeals.suggest(user, TODAY, MealType.LUNCH).suggestions();
        DayTarget target = app.showMealDay.day(user, TODAY).target();
        double budget = target.kcal() / 4;

        assertThat(emptyDay.top()).isNotEmpty().allSatisfy(meal ->
                assertThat(meal.option().perServing().kcal()).isBetween(budget * 0.8 - 0.1, budget * 1.2 + 0.1));

        plan(user, TODAY, MealType.BREAKFAST, "omelette-cheese-pepper");
        Suggestions afterBreakfast = app.suggestMeals.suggest(user, TODAY, MealType.LUNCH).suggestions();
        double left = app.showMealDay.day(user, TODAY).intake().kcalLeft();
        assertThat(afterBreakfast.top()).isNotEmpty()
                .allSatisfy(meal -> assertThat(meal.option().perServing().kcal()).isLessThanOrEqualTo(left));
    }

    @Test
    @DisplayName("RCP-1: suggestions come with each recipe's prep time")
    void prepMinutes() {
        MealSuggestionsView lunch = app.suggestMeals.suggest(user, TODAY, MealType.LUNCH);

        assertThat(lunch.prepMinutes()).containsEntry("chicken-rice-vegetables", 25);
    }

    @Test
    @DisplayName("MEAL-09a: a my meal is saved with computed values, listed, changed and deleted")
    void meal09a() {
        MyMealView meal = app.myMeals.add(user, new MyMealRequest("Piletina i pirinač", Set.of(MealType.LUNCH),
                List.of(new IngredientRequest("chicken-breast", 100), new IngredientRequest("rice-white", 50))));

        assertThat(meal.perServing().kcal()).isCloseTo(120 + 182.5, within(0.001));
        assertThat(app.myMeals.list(user)).extracting(MyMealView::id).containsExactly(meal.id());

        MyMealView changed = app.myMeals.change(user, meal.id(), new MyMealRequest("Piletina", Set.of(MealType.DINNER),
                List.of(new IngredientRequest("chicken-breast", 200))));
        assertThat(changed.perServing().kcal()).isEqualTo(240.0);

        app.myMeals.delete(user, meal.id());
        assertThat(app.myMeals.list(user)).isEmpty();
    }

    @Test
    @DisplayName("MEAL-09a: a my meal with a blank name or an unknown food is refused")
    void meal09aRefused() {
        assertThatThrownBy(() -> app.myMeals.add(user, new MyMealRequest(" ", Set.of(MealType.LUNCH),
                List.of(new IngredientRequest("chicken-breast", 100))))).isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> app.myMeals.add(user, new MyMealRequest("Jednorog", Set.of(MealType.LUNCH),
                List.of(new IngredientRequest("unicorn", 100))))).isInstanceOf(InvalidInputException.class);
    }

    @Test
    @DisplayName("MEAL-09b: my meals that fit come first in suggestions")
    void meal09b() {
        MyMealView tortilla = app.myMeals.add(user, new MyMealRequest("Tortilja", Set.of(MealType.BREAKFAST),
                List.of(new IngredientRequest("protein-tortilla", 60), new IngredientRequest("egg", 150),
                        new IngredientRequest("turkey-ham", 80), new IngredientRequest("mladi-sir", 40))));

        Suggestions breakfast = app.suggestMeals.suggest(user, TODAY, MealType.BREAKFAST).suggestions();

        assertThat(ids(breakfast.top()).getFirst()).isEqualTo(tortilla.id());
    }

    @Test
    @DisplayName("MEAL-10a, MEAL-10b: a saved training-day template fills the next training day once, as planned")
    void meal10() {
        FoodEntry breakfast = plan(user, TODAY, MealType.BREAKFAST, "protein-tortilla-eggs");
        app.logFood.change(user, breakfast.id(), new EntryChange(MealType.BREAKFAST, 1, true));
        plan(user, TODAY, MealType.LUNCH, "chicken-rice-vegetables");
        app.mealTemplates.saveFromDay(user, DayKind.TRAINING, TODAY);

        LocalDate thursday = TODAY.plusDays(2);
        MealDayView filled = app.showMealDay.day(user, thursday);

        assertThat(filled.filledFromTemplate()).isTrue();
        assertThat(filled.entries()).extracting(FoodEntry::refId)
                .containsExactlyInAnyOrder("protein-tortilla-eggs", "chicken-rice-vegetables");
        assertThat(filled.entries()).noneMatch(FoodEntry::eaten);

        filled.entries().forEach(entry -> app.logFood.delete(user, entry.id()));
        assertThat(app.showMealDay.day(user, thursday).entries()).isEmpty();
    }

    @Test
    @DisplayName("MEAL-10b: a rest day is not filled from the training-day template, and past days never are")
    void meal10bKinds() {
        plan(user, TODAY, MealType.LUNCH, "chicken-rice-vegetables");
        app.mealTemplates.saveFromDay(user, DayKind.TRAINING, TODAY);
        app.clock.advance(Duration.ofDays(7));

        assertThat(app.showMealDay.day(user, TODAY.plusDays(8)).entries()).isEmpty();
        assertThat(app.showMealDay.day(user, TODAY.plusDays(3)).entries()).isEmpty();
    }

    @Test
    @DisplayName("MEAL-10c: after the template fills the day, suggestions use fill-up")
    void meal10c() {
        plan(user, TODAY, MealType.BREAKFAST, "omelette-cheese-pepper");
        app.mealTemplates.saveFromDay(user, DayKind.TRAINING, TODAY);
        LocalDate thursday = TODAY.plusDays(2);

        app.showMealDay.day(user, thursday);
        Suggestions dinner = app.suggestMeals.suggest(user, thursday, MealType.DINNER).suggestions();
        int left = app.showMealDay.day(user, thursday).intake().kcalLeft();

        assertThat(dinner.top()).hasSize(5)
                .allSatisfy(meal -> assertThat(meal.option().perServing().kcal()).isLessThanOrEqualTo(left));
    }

    @Test
    @DisplayName("MEAL-10a: templates can be read and deleted")
    void meal10aDelete() {
        plan(user, TODAY, MealType.LUNCH, "chicken-rice-vegetables");
        app.mealTemplates.saveFromDay(user, DayKind.REST, TODAY);

        assertThat(app.mealTemplates.all(user)).containsKey(DayKind.REST);
        app.mealTemplates.delete(user, DayKind.REST);
        assertThat(app.mealTemplates.all(user)).isEmpty();
    }

    @Test
    @DisplayName("FOOD-6: foods are found by search and by id")
    void food6() {
        assertThat(app.findFoods.search(user, "cevapi")).extracting(food -> food.id()).containsExactly("cevapi-raw");
        assertThat(app.findFoods.byIds(user, List.of("egg", "unicorn"))).extracting(food -> food.id()).containsExactly("egg");
    }

    @Test
    @DisplayName("MEAL-04a: an unknown recipe is not found")
    void meal04a() {
        assertThatThrownBy(() -> app.findFoods.recipe("unicorn-stew")).isInstanceOf(MealItemNotFoundException.class);
    }

    @Test
    @DisplayName("PRF-04e, PRF-04f: unknown disliked foods and exceptions outside a disliked group are refused")
    void prf04Refused() {
        assertThatThrownBy(() -> app.saveAnswers.saveFood(user, new FoodChoice(DietType.OMNIVORE, Set.of(), Set.of(), 4,
                CarbStyle.BALANCED, Set.of("unicorn"), Set.of()))).isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> app.saveAnswers.saveFood(user, new FoodChoice(DietType.OMNIVORE, Set.of(), Set.of(), 4,
                CarbStyle.BALANCED, Set.of(), Set.of("tuna-water")))).isInstanceOf(InvalidInputException.class);
    }

    @Test
    @DisplayName("DAY-7: a day counts as food logged when what was eaten is at least half the day's target")
    void day7() {
        app.logFood.add(user, TODAY, new EntryRequest(MealType.LUNCH, EntryKind.FOOD, "chicken-breast", 2000, true));

        assertThat(app.loggedFood.daysLogged(user, TODAY, TODAY)).isEqualTo(1);
        assertThat(app.loggedFood.daysLogged(user, TODAY.minusDays(1), TODAY.minusDays(1))).isZero();
    }

    @Test
    @DisplayName("FOOD: entries are scaled from what was logged, not rounded")
    void keptValues() {
        FoodEntry egg = app.logFood.add(user, TODAY, new EntryRequest(MealType.BREAKFAST, EntryKind.FOOD, "egg", 50, true));

        assertThat(egg.nutrients()).isEqualTo(new Nutrients(71.5, 6.3, 4.75, 0.35, 0));
    }
}
