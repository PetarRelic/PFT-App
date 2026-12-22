package com.pftapp.application.foodlog;

import com.pftapp.domain.foodlog.EstimatedFood;

import java.util.List;

/** The AI's answer, not checked yet. No foods when the text names none (AIL-9). */
public record MealInterpretation(List<EstimatedFood> foods, AiUsage usage) {
}
