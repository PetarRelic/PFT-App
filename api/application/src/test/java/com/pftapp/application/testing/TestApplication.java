package com.pftapp.application.testing;

import com.pftapp.application.account.DeleteAccount;
import com.pftapp.application.account.GetAccount;
import com.pftapp.application.account.LogIn;
import com.pftapp.application.account.SignUp;
import com.pftapp.application.foodlog.AiRequestReport;
import com.pftapp.application.foodlog.ConfirmDraft;
import com.pftapp.application.foodlog.DraftMealFromText;
import com.pftapp.application.foodlog.EstimateFoods;
import com.pftapp.application.gym.FollowPlan;
import com.pftapp.application.gym.GetWorkouts;
import com.pftapp.application.gym.GymData;
import com.pftapp.application.gym.LogWorkout;
import com.pftapp.application.gym.MoveTrainingDays;
import com.pftapp.application.gym.OwnExercises;
import com.pftapp.application.gym.ShowPlan;
import com.pftapp.application.meals.FindFoods;
import com.pftapp.application.meals.LogFood;
import com.pftapp.application.meals.LoggedFood;
import com.pftapp.application.meals.MealData;
import com.pftapp.application.meals.MealTemplates;
import com.pftapp.application.meals.MyFoods;
import com.pftapp.application.scan.LookUpBarcode;
import com.pftapp.application.scan.ParseLabel;
import com.pftapp.application.meals.MyMeals;
import com.pftapp.application.meals.UserFoods;
import com.pftapp.application.meals.ShowMealDay;
import com.pftapp.application.meals.SuggestDinner;
import com.pftapp.application.meals.SuggestMeals;
import com.pftapp.application.onboarding.CompleteOnboarding;
import com.pftapp.application.onboarding.SaveAnswers;
import com.pftapp.application.onboarding.ShowTargets;
import com.pftapp.application.privacy.ExportUserData;
import com.pftapp.application.privacy.UserDataSources;
import com.pftapp.application.progress.AcceptedChanges;
import com.pftapp.application.progress.AnswerCheckIn;
import com.pftapp.application.progress.LogDay;
import com.pftapp.application.progress.ProgressData;
import com.pftapp.application.progress.RecordWeight;
import com.pftapp.application.progress.ShowProgress;
import com.pftapp.application.progress.ShowWeek;
import com.pftapp.application.session.LogOut;
import com.pftapp.application.session.RefreshSession;
import com.pftapp.application.session.SessionIssuer;
import com.pftapp.application.stepsync.InMemorySyncRequests;
import com.pftapp.application.stepsync.ManageStepSyncKey;
import com.pftapp.application.stepsync.SyncSteps;
import com.pftapp.domain.food.FoodCatalogue;
import com.pftapp.domain.food.RecipeBook;
import com.pftapp.domain.food.TopUpList;
import com.pftapp.domain.gym.ExerciseCatalogue;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/** All use cases wired to in-memory adapters, as the Spring wiring does with real ones. */
public class TestApplication {

    public static final Instant START = Instant.parse("2026-12-01T08:00:00Z");

    public final MutableClock clock = new MutableClock(START);
    public final InMemoryUserAccounts accounts = new InMemoryUserAccounts();
    public final PlainTextHasher hasher = new PlainTextHasher();
    public final InMemoryLoginAttempts attempts = new InMemoryLoginAttempts();
    public final InMemoryRefreshTokens refreshTokens = new InMemoryRefreshTokens();
    public final InMemoryAnswersStore answers = new InMemoryAnswersStore();
    public final SequentialTokens tokens = new SequentialTokens();

    public final SessionIssuer sessions = new SessionIssuer(tokens, tokens, refreshTokens, clock);
    public final SignUp signUp = new SignUp(accounts, hasher, sessions, clock);
    public final LogIn logIn = new LogIn(accounts, hasher, attempts, sessions, clock);
    public final RefreshSession refresh = new RefreshSession(refreshTokens, sessions, clock);
    public final LogOut logOut = new LogOut(refreshTokens);
    public final DeleteAccount deleteAccount = new DeleteAccount(accounts, refreshTokens);
    public final InMemoryEntitlements entitlements = new InMemoryEntitlements();
    public final GetAccount getAccount = new GetAccount(accounts, answers, entitlements, clock);
    public final InMemoryDailyLogs dailyLogs = new InMemoryDailyLogs();
    public final InMemoryPlanChanges planChanges = new InMemoryPlanChanges();
    public final RecordWeight recordWeight = new RecordWeight(dailyLogs);
    public final FoodCatalogue foodCatalogue = FoodCatalogue.standard();
    public final RecipeBook recipeBook = RecipeBook.standard(foodCatalogue);

    public final SaveAnswers saveAnswers = new SaveAnswers(accounts, answers, recordWeight, foodCatalogue, clock);
    public final ShowTargets showTargets = new ShowTargets(accounts, answers, new AcceptedChanges(planChanges), clock);
    public final CompleteOnboarding completeOnboarding = new CompleteOnboarding(accounts, answers, recordWeight, clock);

    public final InMemoryTrainingSchedules schedules = new InMemoryTrainingSchedules();
    public final InMemoryWorkouts workouts = new InMemoryWorkouts();
    public final InMemoryOwnExercises ownExercises = new InMemoryOwnExercises();
    public final GymData gymData = new GymData(accounts, answers, schedules, workouts, ownExercises,
            ExerciseCatalogue.standard(), clock);
    public final ShowPlan showPlan = new ShowPlan(gymData);
    public final MoveTrainingDays moveTrainingDays = new MoveTrainingDays(gymData, schedules);
    public final FollowPlan followPlan = new FollowPlan(gymData, schedules);
    public final LogWorkout logWorkout = new LogWorkout(gymData, workouts);
    public final GetWorkouts getWorkouts = new GetWorkouts(gymData, workouts);
    public final OwnExercises exercises = new OwnExercises(gymData, ownExercises, workouts);

    public final InMemoryFoodEntries foodEntries = new InMemoryFoodEntries();
    public final InMemoryMyMeals myMealStore = new InMemoryMyMeals();
    public final InMemoryMyFoods myFoodStore = new InMemoryMyFoods();
    public final UserFoods userFoods = new UserFoods(foodCatalogue, myFoodStore);
    public final InMemoryMealTemplates mealTemplateStore = new InMemoryMealTemplates();
    public final InMemoryFoodDays foodDays = new InMemoryFoodDays();
    public final MealData mealData = new MealData(accounts, answers, showTargets, showPlan, foodCatalogue, recipeBook,
            myMealStore, userFoods, clock);
    public final ShowMealDay showMealDay = new ShowMealDay(mealData, foodEntries, mealTemplateStore, foodDays);
    public final SuggestMeals suggestMeals = new SuggestMeals(mealData, foodEntries);
    public final SuggestDinner suggestDinner = new SuggestDinner(mealData, foodEntries, TopUpList.standard(foodCatalogue));
    public final LogFood logFood = new LogFood(mealData, foodEntries, foodDays);
    public final MyMeals myMeals = new MyMeals(mealData, myMealStore);
    public final MyFoods myFoods = new MyFoods(mealData, myFoodStore, myMealStore);
    public final MealTemplates mealTemplates = new MealTemplates(mealData, foodEntries, mealTemplateStore);
    public final FindFoods findFoods = new FindFoods(userFoods, recipeBook);
    public final LoggedFood loggedFood = new LoggedFood(mealData, foodEntries);

    public final ProgressData progressData = new ProgressData(accounts, answers, dailyLogs, planChanges, loggedFood, clock);
    public final LogDay logDay = new LogDay(progressData, dailyLogs, answers, planChanges);
    public final ShowProgress showProgress = new ShowProgress(progressData);
    public final AnswerCheckIn answerCheckIn = new AnswerCheckIn(progressData, planChanges);
    public final ShowWeek showWeek = new ShowWeek(progressData, showPlan, getWorkouts, exercises, loggedFood);

    public final InMemoryStepSyncKeys stepSyncKeys = new InMemoryStepSyncKeys();
    public final ManageStepSyncKey manageStepSyncKey = new ManageStepSyncKey(accounts, stepSyncKeys, tokens, clock);
    public final SyncSteps syncSteps = new SyncSteps(stepSyncKeys, new InMemorySyncRequests(), dailyLogs, clock);

    public final InMemoryProductCache productCache = new InMemoryProductCache();
    public final FakeProductSource productSource = new FakeProductSource();
    public final LookUpBarcode lookUpBarcode = new LookUpBarcode(accounts, myFoodStore, productCache, productSource, clock);
    public final ParseLabel parseLabel = new ParseLabel();

    public final FakeMealTextInterpreter interpreter = new FakeMealTextInterpreter();
    public final InMemoryDraftCache draftCache = new InMemoryDraftCache();
    public final InMemoryAiDailyUsage aiDailyUsage = new InMemoryAiDailyUsage();
    public final List<AiRequestReport> aiRequests = new ArrayList<>();
    public final DraftMealFromText draftMealFromText = new DraftMealFromText(entitlements, mealData, userFoods, myFoodStore,
            draftCache, aiDailyUsage, new EstimateFoods(interpreter, clock), aiRequests::add, clock);
    public final ConfirmDraft confirmDraft = new ConfirmDraft(mealData, myFoods, logFood, draftCache, interpreter,
            Runnable::run, clock);

    public final ExportUserData exportUserData = new ExportUserData(
            new UserDataSources(accounts, answers, schedules, ownExercises, workouts, dailyLogs, planChanges, foodEntries,
                    myMealStore, mealTemplateStore, stepSyncKeys, myFoodStore, entitlements),
            showTargets, userFoods, clock);
}
