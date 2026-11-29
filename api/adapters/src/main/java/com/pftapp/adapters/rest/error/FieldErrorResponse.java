package com.pftapp.adapters.rest.error;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record FieldErrorResponse(String rule, String field, Double min, Double max) {
}
