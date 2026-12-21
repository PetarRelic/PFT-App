package com.pftapp.application.meals;

import com.pftapp.application.account.UserId;
import com.pftapp.domain.food.DinnerHelper;
import com.pftapp.domain.food.DinnerRequest;
import com.pftapp.domain.food.MealType;
import com.pftapp.domain.food.TopUpList;

import java.time.LocalDate;
import java.util.List;

/** The Dinner suggestion of a day (DIN-1 to DIN-10). Worked out when asked, never stored (DIN-10d). */
public class SuggestDinner {

    private final MealData data;
    private final FoodEntryStore entries;
    private final TopUpList topUps;
    private final DinnerHelper helper = new DinnerHelper();

    public SuggestDinner(MealData data, FoodEntryStore entries, TopUpList topUps) {
        this.data = data;
        this.entries = entries;
        this.topUps = topUps;
    }

    public DinnerSuggestionView suggest(UserId userId, LocalDate date) {
        UserMeals user = data.load(userId);
        ShowMealDay.Dates.requirePlannable(date, data.today());
        List<FoodEntry> dayEntries = entries.between(userId, date, date);
        List<FoodEntry> outsideDinner = dayEntries.stream().filter(entry -> entry.mealType() != MealType.DINNER).toList();
        DinnerRequest request = new DinnerRequest(data.options(userId), topUps.foods(), user.filter(),
                MealData.target(user, data.dayKind(userId, date)), ShowMealDay.total(outsideDinner, false));
        return new DinnerSuggestionView(helper.suggest(request), outsideDinner.size() < dayEntries.size());
    }
}
