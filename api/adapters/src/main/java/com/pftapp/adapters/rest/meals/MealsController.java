package com.pftapp.adapters.rest.meals;

import com.pftapp.adapters.rest.CurrentUser;
import com.pftapp.application.meals.LogFood;
import com.pftapp.application.meals.ShowMealDay;
import com.pftapp.application.meals.SuggestDinner;
import com.pftapp.application.meals.SuggestMeals;
import com.pftapp.domain.food.MealType;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.UUID;

/** A day of meals, its suggestions, its dinner suggestion and its entries (docs/specs/meals.md, dinner-helper.md). */
@RestController
public class MealsController {

    private final ShowMealDay showMealDay;
    private final SuggestMeals suggestMeals;
    private final SuggestDinner suggestDinner;
    private final LogFood logFood;

    public MealsController(ShowMealDay showMealDay, SuggestMeals suggestMeals, SuggestDinner suggestDinner, LogFood logFood) {
        this.showMealDay = showMealDay;
        this.suggestMeals = suggestMeals;
        this.suggestDinner = suggestDinner;
        this.logFood = logFood;
    }

    @GetMapping("/api/meals/days/{date}")
    MealDayResponse day(@AuthenticationPrincipal Jwt accessToken,
                        @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return MealDayResponse.from(showMealDay.day(CurrentUser.of(accessToken), date));
    }

    @GetMapping("/api/meals/days/{date}/suggestions")
    MealSuggestionsResponse suggestions(@AuthenticationPrincipal Jwt accessToken,
                                        @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                                        @RequestParam MealType mealType) {
        return MealSuggestionsResponse.from(mealType, suggestMeals.suggest(CurrentUser.of(accessToken), date, mealType));
    }

    @GetMapping("/api/meals/days/{date}/dinner-suggestion")
    DinnerSuggestionResponse dinnerSuggestion(@AuthenticationPrincipal Jwt accessToken,
                                              @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return DinnerSuggestionResponse.from(suggestDinner.suggest(CurrentUser.of(accessToken), date));
    }

    @PostMapping("/api/meals/days/{date}/entries")
    ResponseEntity<FoodEntryResponse> add(@AuthenticationPrincipal Jwt accessToken,
                                          @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                                          @RequestBody EntryRequestDto request) {
        FoodEntryResponse added = FoodEntryResponse.from(
                logFood.add(CurrentUser.of(accessToken), date, request.toApplication()));
        return ResponseEntity.status(HttpStatus.CREATED).body(added);
    }

    @PutMapping("/api/meals/entries/{entryId}")
    FoodEntryResponse change(@AuthenticationPrincipal Jwt accessToken, @PathVariable UUID entryId,
                             @RequestBody EntryChangeDto request) {
        return FoodEntryResponse.from(logFood.change(CurrentUser.of(accessToken), entryId, request.toApplication()));
    }

    @DeleteMapping("/api/meals/entries/{entryId}")
    ResponseEntity<Void> delete(@AuthenticationPrincipal Jwt accessToken, @PathVariable UUID entryId) {
        logFood.delete(CurrentUser.of(accessToken), entryId);
        return ResponseEntity.noContent().build();
    }
}
