package com.pftapp.adapters.rest.error;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.DayOfWeek;
import java.util.List;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record FieldErrorResponse(String rule, String field, Double min, Double max, List<DayOfWeek> days) {

    public FieldErrorResponse(String rule, String field, Double min, Double max) {
        this(rule, field, min, max, null);
    }

    static FieldErrorResponse withDays(String rule, String field, List<DayOfWeek> days) {
        return new FieldErrorResponse(rule, field, null, null, days);
    }
}
