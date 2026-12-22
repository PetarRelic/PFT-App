package com.pftapp.application.foodlog;

import com.pftapp.domain.food.MealType;
import com.pftapp.domain.foodlog.DraftRow;

import java.time.LocalDate;
import java.util.List;

/** AIL-1: a meal ready to confirm, and the names of foods whose numbers don't add up (AIL-13). */
public record MealDraft(MealType mealType, LocalDate date, List<DraftRow> rows, List<String> couldNotWorkOut) {

    public static final int MAX_ROWS = 30;
}
