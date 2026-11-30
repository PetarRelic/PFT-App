package com.pftapp.application.meals;

import com.pftapp.application.account.UserId;
import com.pftapp.domain.food.MealSuggester;
import com.pftapp.domain.food.MealType;
import com.pftapp.domain.food.Recipe;
import com.pftapp.domain.food.SuggestedMeal;
import com.pftapp.domain.food.SuggestionRequest;
import com.pftapp.domain.food.Suggestions;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** Suggestions for one meal type of a day (MEAL-02, SUG-3 to SUG-6). Worked out when asked, never stored (SUG-7). */
public class SuggestMeals {

    private final MealData data;
    private final FoodEntryStore entries;
    private final MealSuggester suggester = new MealSuggester();

    public SuggestMeals(MealData data, FoodEntryStore entries) {
        this.data = data;
        this.entries = entries;
    }

    public MealSuggestionsView suggest(UserId userId, LocalDate date, MealType type) {
        UserMeals user = data.load(userId);
        ShowMealDay.Dates.requirePlannable(date, data.today());
        List<FoodEntry> dayEntries = entries.between(userId, date, date);
        Suggestions suggestions = suggester.suggest(new SuggestionRequest(
                data.options(userId), user.filter(), type, MealData.target(user, data.dayKind(userId, date)),
                user.food().mealsPerDay(), ShowMealDay.total(dayEntries, false), dayEntries.isEmpty()));
        return new MealSuggestionsView(suggestions, prepMinutes(suggestions));
    }

    private Map<String, Integer> prepMinutes(Suggestions suggestions) {
        Map<String, Recipe> recipes = data.recipes().all().stream().collect(Collectors.toMap(Recipe::id, Function.identity()));
        return Stream.concat(suggestions.all().stream(), suggestions.closest().stream())
                .map(SuggestedMeal::option)
                .filter(option -> recipes.containsKey(option.id()))
                .distinct()
                .collect(Collectors.toMap(option -> option.id(), option -> recipes.get(option.id()).prepMinutes()));
    }
}
