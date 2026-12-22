package com.pftapp.application.foodlog;

import com.pftapp.domain.foodlog.DraftRow;

import java.util.List;

/** The checked rows of a text, the names left out (AIL-13), and what the AI calls used. */
public record EstimatedMeal(List<DraftRow> rows, List<String> couldNotWorkOut, int calls, AiUsage usage) {
}
