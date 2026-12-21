package com.pftapp.application.meals;

import com.pftapp.domain.food.DinnerSuggestion;

/** DIN-9: the dinner helper's answer, and whether the dinner slot already has an entry. */
public record DinnerSuggestionView(DinnerSuggestion suggestion, boolean dinnerPlanned) {
}
