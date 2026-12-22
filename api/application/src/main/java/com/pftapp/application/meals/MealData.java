package com.pftapp.application.meals;

import com.pftapp.application.account.AccountNotFoundException;
import com.pftapp.application.account.UserAccounts;
import com.pftapp.application.account.UserId;
import com.pftapp.application.gym.DayView;
import com.pftapp.application.gym.ShowPlan;
import com.pftapp.application.onboarding.AnswersStore;
import com.pftapp.application.onboarding.ShowTargets;
import com.pftapp.application.onboarding.StepMissingException;
import com.pftapp.domain.food.DayTarget;
import com.pftapp.domain.food.Food;
import com.pftapp.domain.food.FoodCatalogue;
import com.pftapp.domain.food.Ingredient;
import com.pftapp.domain.food.MealOption;
import com.pftapp.domain.food.MealSlots;
import com.pftapp.domain.food.MealType;
import com.pftapp.domain.food.MyMeal;
import com.pftapp.domain.food.Recipe;
import com.pftapp.domain.food.RecipeBook;
import com.pftapp.domain.macros.CarbStyle;
import com.pftapp.domain.macros.DayMacros;
import com.pftapp.domain.onboarding.Answers;
import com.pftapp.domain.onboarding.OnboardingStep;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.stream.IntStream;
import java.util.stream.Stream;

/** Loads what the meal use cases need about one user. Shared by the meal use cases. */
public class MealData {

    private final UserAccounts accounts;
    private final AnswersStore answers;
    private final ShowTargets showTargets;
    private final ShowPlan showPlan;
    private final FoodCatalogue catalogue;
    private final RecipeBook recipes;
    private final MyMealStore myMeals;
    private final UserFoods foods;
    private final Clock clock;

    public MealData(UserAccounts accounts, AnswersStore answers, ShowTargets showTargets, ShowPlan showPlan,
                    FoodCatalogue catalogue, RecipeBook recipes, MyMealStore myMeals, UserFoods foods, Clock clock) {
        this.accounts = accounts;
        this.answers = answers;
        this.showTargets = showTargets;
        this.showPlan = showPlan;
        this.catalogue = catalogue;
        this.recipes = recipes;
        this.myMeals = myMeals;
        this.foods = foods;
        this.clock = clock;
    }

    /** The questionnaire must be complete (PRF-00f). */
    UserMeals load(UserId userId) {
        accounts.findById(userId).orElseThrow(AccountNotFoundException::new);
        Answers userAnswers = answers.load(userId);
        if (!userAnswers.isComplete()) {
            throw new StepMissingException(OnboardingStep.SUMMARY);
        }
        return new UserMeals(userAnswers.food().orElseThrow(), showTargets.current(userId),
                userAnswers.body().orElseThrow().sex().calorieFloorKcal());
    }

    /** SUG-1: the meals the user has on a day they can plan (DAY-3). */
    public List<MealType> mealsOn(UserId userId, LocalDate date) {
        UserMeals user = load(userId);
        ShowMealDay.Dates.requirePlannable(date, today());
        return MealSlots.forMealsPerDay(user.food().mealsPerDay());
    }

    /** SUG-2: a day with a planned session or a logged workout is a training day. */
    DayKind dayKind(UserId userId, LocalDate date) {
        DayView day = showPlan.week(userId, date).days().stream()
                .filter(candidate -> candidate.date().equals(date))
                .findFirst()
                .orElseThrow();
        return day.session().isPresent() || !day.workouts().isEmpty() ? DayKind.TRAINING : DayKind.REST;
    }

    /** SUG-2: MAC targets of that kind of day. */
    static DayTarget target(UserMeals user, DayKind kind) {
        DayMacros macros = kind == DayKind.TRAINING ? user.targets().macros().trainingDay() : user.targets().macros().restDay();
        return new DayTarget(macros.kcal(), macros.proteinG(), macros.fatG(), macros.carbsG(), user.floorKcal(),
                user.food().carbStyle() == CarbStyle.LOW_CARB);
    }

    /** SUG-3: the recipes and the user's own meals. */
    List<MealOption> options(UserId userId) {
        Stream<MealOption> mine = myMeals.all(userId).stream().flatMap(stored -> myMeal(userId, stored).stream()).map(MyMeal::toOption);
        return Stream.concat(recipes.options().stream(), mine).toList();
    }

    /** A stored my meal with its foods; empty when a food left the catalogue. */
    Optional<MyMeal> myMeal(UserId userId, StoredMyMeal stored) {
        List<Optional<Food>> foods = stored.ingredients().stream().map(ingredient -> food(userId, ingredient.foodId())).toList();
        if (foods.stream().anyMatch(Optional::isEmpty)) {
            return Optional.empty();
        }
        List<Ingredient> ingredients = IntStream.range(0, foods.size())
                .mapToObj(i -> new Ingredient(foods.get(i).orElseThrow(), stored.ingredients().get(i).grams()))
                .toList();
        return Optional.of(new MyMeal(stored.id(), stored.name(), stored.mealTypes(), ingredients));
    }

    /** DAY-1: what an entry refers to, with nutrients per serving (recipes, my meals) or per gram (foods). */
    Optional<LoggableItem> item(UserId userId, EntryKind kind, String refId) {
        return switch (kind) {
            case RECIPE -> recipes.find(refId).map(Recipe::toOption).map(MealData::perServing);
            case MY_MEAL -> myMeals.find(userId, refId).flatMap(stored -> myMeal(userId, stored)).map(MyMeal::toOption).map(MealData::perServing);
            case FOOD -> food(userId, refId)
                    .map(food -> new LoggableItem(food.nameSr(), food.nameEn(), food.forGrams(1), food.allergens()));
        };
    }

    /** A catalogue food, or one of the user's my foods by its my: id (UFD-3). */
    Optional<Food> food(UserId userId, String foodId) {
        return foods.find(userId, foodId);
    }

    private static LoggableItem perServing(MealOption option) {
        return new LoggableItem(option.nameSr(), option.nameEn(), option.perServing(), option.allergens());
    }

    public FoodCatalogue catalogue() {
        return catalogue;
    }

    RecipeBook recipes() {
        return recipes;
    }

    public LocalDate today() {
        return LocalDate.now(clock);
    }
}
