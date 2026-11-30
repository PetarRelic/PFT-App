package com.pftapp.adapters.rest.gym;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record LastResultResponse(ExerciseResultResponse lastResult) {
}
