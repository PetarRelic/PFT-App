package com.pftapp.application.foodlog;

import com.pftapp.domain.foodlog.MealText;

import java.util.List;

/** What the AI is asked. With corrections, it answers only those rows again, in the same order (AIL-13). */
public record MealQuestion(MealText text, AppLanguage language, List<Correction> corrections) {
}
