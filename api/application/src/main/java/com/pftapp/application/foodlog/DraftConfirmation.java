package com.pftapp.application.foodlog;

import java.util.List;

/** AIL-4: the draft's text, meal and day with the rows the user confirmed. */
public record DraftConfirmation(DraftRequest request, List<ConfirmedRow> rows) {
}
