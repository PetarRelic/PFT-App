package com.pftapp.application.foodlog;

import com.pftapp.domain.foodlog.AmountSource;
import com.pftapp.domain.foodlog.EstimatedFood;

/** AIL-4: one row of a draft as the user confirmed it. */
public sealed interface ConfirmedRow {

    /** A catalogue food or one of the user's my foods. */
    record Known(String foodId, double grams, AmountSource amountSource) implements ConfirmedRow {
    }

    /** @param confirmedOdd the user kept values that don't add up (UFD-2a) */
    record Estimate(EstimatedFood food, boolean confirmedOdd) implements ConfirmedRow {
    }
}
