package com.pftapp.app;

import com.pftapp.adapters.persistence.meals.JdbcFoodDays;
import com.pftapp.adapters.persistence.meals.JdbcFoodEntries;
import com.pftapp.adapters.persistence.meals.JdbcMealTemplates;
import com.pftapp.adapters.persistence.meals.JdbcMyFoods;
import com.pftapp.adapters.persistence.meals.JdbcMyMeals;
import com.pftapp.adapters.rest.meals.FoodsController;
import com.pftapp.adapters.rest.meals.MealsController;
import com.pftapp.adapters.rest.meals.MyFoodsController;
import com.pftapp.adapters.rest.meals.MyMealsController;
import com.pftapp.application.account.UserAccounts;
import com.pftapp.application.gym.ShowPlan;
import com.pftapp.application.meals.FindFoods;
import com.pftapp.application.meals.FoodDayStore;
import com.pftapp.application.meals.FoodEntryStore;
import com.pftapp.application.meals.LogFood;
import com.pftapp.application.meals.LoggedFood;
import com.pftapp.application.meals.MealData;
import com.pftapp.application.meals.MealTemplateStore;
import com.pftapp.application.meals.MealTemplates;
import com.pftapp.application.meals.MyFoodStore;
import com.pftapp.application.meals.MyFoods;
import com.pftapp.application.meals.MyMealStore;
import com.pftapp.application.meals.MyMeals;
import com.pftapp.application.meals.ShowMealDay;
import com.pftapp.application.meals.SuggestDinner;
import com.pftapp.application.meals.SuggestMeals;
import com.pftapp.application.meals.UserFoods;
import com.pftapp.application.onboarding.AnswersStore;
import com.pftapp.application.onboarding.ShowTargets;
import com.pftapp.application.progress.FoodLog;
import com.pftapp.domain.food.FoodCatalogue;
import com.pftapp.domain.food.RecipeBook;
import com.pftapp.domain.food.TopUpList;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.time.Clock;

/**
 * Wires the food catalogue, recipes, my foods and meal use cases to their adapters (milestone 6, docs/specs/meals.md;
 * my foods: docs/specs/food-scanning.md).
 */
@Configuration(proxyBeanMethods = false)
class MealsConfiguration {

    @Bean
    FoodCatalogue foodCatalogue() {
        return FoodCatalogue.standard();
    }

    @Bean
    RecipeBook recipeBook(FoodCatalogue catalogue) {
        return RecipeBook.standard(catalogue);
    }

    @Bean
    FoodEntryStore foodEntryStore(JdbcClient jdbc) {
        return new JdbcFoodEntries(jdbc);
    }

    @Bean
    MyMealStore myMealStore(JdbcClient jdbc) {
        return new JdbcMyMeals(jdbc);
    }

    @Bean
    MealTemplateStore mealTemplateStore(JdbcClient jdbc) {
        return new JdbcMealTemplates(jdbc);
    }

    @Bean
    FoodDayStore foodDayStore(JdbcClient jdbc) {
        return new JdbcFoodDays(jdbc);
    }

    @Bean
    MyFoodStore myFoodStore(JdbcClient jdbc) {
        return new JdbcMyFoods(jdbc);
    }

    @Bean
    UserFoods userFoods(FoodCatalogue catalogue, MyFoodStore myFoods) {
        return new UserFoods(catalogue, myFoods);
    }

    @Bean
    MealData mealData(UserAccounts accounts, AnswersStore answers, ShowTargets showTargets, ShowPlan showPlan,
                      FoodCatalogue catalogue, RecipeBook recipes, MyMealStore myMeals, UserFoods foods, Clock clock) {
        return new MealData(accounts, answers, showTargets, showPlan, catalogue, recipes, myMeals, foods, clock);
    }

    /** DAY-8: the check-in counts food-logged days from the entries (ADJ-9). */
    @Bean
    FoodLog foodLog(MealData data, FoodEntryStore entries) {
        return new LoggedFood(data, entries);
    }

    @Bean
    ShowMealDay showMealDay(MealData data, FoodEntryStore entries, MealTemplateStore templates, FoodDayStore days) {
        return new ShowMealDay(data, entries, templates, days);
    }

    @Bean
    SuggestMeals suggestMeals(MealData data, FoodEntryStore entries) {
        return new SuggestMeals(data, entries);
    }

    @Bean
    SuggestDinner suggestDinner(MealData data, FoodEntryStore entries, FoodCatalogue catalogue) {
        return new SuggestDinner(data, entries, TopUpList.standard(catalogue));
    }

    @Bean
    LogFood logFood(MealData data, FoodEntryStore entries, FoodDayStore days) {
        return new LogFood(data, entries, days);
    }

    @Bean
    MyMeals myMeals(MealData data, MyMealStore store) {
        return new MyMeals(data, store);
    }

    @Bean
    MyFoods myFoods(MealData data, MyFoodStore store, MyMealStore myMeals) {
        return new MyFoods(data, store, myMeals);
    }

    @Bean
    MealTemplates mealTemplates(MealData data, FoodEntryStore entries, MealTemplateStore store) {
        return new MealTemplates(data, entries, store);
    }

    @Bean
    FindFoods findFoods(UserFoods foods, RecipeBook recipes) {
        return new FindFoods(foods, recipes);
    }

    @Bean
    FoodsController foodsController(FindFoods findFoods) {
        return new FoodsController(findFoods);
    }

    @Bean
    MealsController mealsController(ShowMealDay showMealDay, SuggestMeals suggestMeals, SuggestDinner suggestDinner,
                                    LogFood logFood) {
        return new MealsController(showMealDay, suggestMeals, suggestDinner, logFood);
    }

    @Bean
    MyFoodsController myFoodsController(MyFoods myFoods) {
        return new MyFoodsController(myFoods);
    }

    @Bean
    MyMealsController myMealsController(MyMeals myMeals, MealTemplates mealTemplates) {
        return new MyMealsController(myMeals, mealTemplates);
    }
}
