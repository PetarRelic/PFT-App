package com.pftapp.application.foodlog;

import com.pftapp.domain.foodlog.AmountSource;

import java.time.Instant;
import java.util.List;

/** CCH-2, CCH-3: the rows as the user confirmed them, without any nutrition. */
public record CachedDraft(List<Row> rows, Instant confirmedAt) {

    public record Row(String foodId, double grams, AmountSource amountSource) {
    }
}
