package com.pftapp.adapters.rest.stepsync;

import tools.jackson.databind.JsonNode;

import java.time.LocalDate;
import java.util.Optional;

/**
 * What a phone sends (SYNC-05, SYNC-06). Steps are read loosely, because Shortcuts may send them as a number,
 * a decimal or text (SYNC-09); anything else counts as missing.
 */
public record SyncStepsRequest(JsonNode steps, LocalDate date) {

    Double stepsValue() {
        if (steps == null) {
            return null;
        }
        if (steps.isNumber()) {
            return steps.doubleValue();
        }
        if (steps.isString()) {
            return parse(steps.stringValue().trim());
        }
        return null;
    }

    Optional<LocalDate> day() {
        return Optional.ofNullable(date);
    }

    private static Double parse(String text) {
        try {
            return Double.valueOf(text);
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
