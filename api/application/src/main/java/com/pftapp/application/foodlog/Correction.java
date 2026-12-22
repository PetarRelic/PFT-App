package com.pftapp.application.foodlog;

import com.pftapp.domain.foodlog.EstimateProblem;
import com.pftapp.domain.foodlog.EstimatedFood;

import java.util.List;

/** AIL-13: a row the AI must answer again, and why. */
public record Correction(EstimatedFood food, List<EstimateProblem> problems) {
}
