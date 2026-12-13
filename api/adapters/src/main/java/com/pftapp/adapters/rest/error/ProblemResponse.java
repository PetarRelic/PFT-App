package com.pftapp.adapters.rest.error;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.util.List;

/** RFC 9457 problem details with the contract's machine-readable code. */
@JsonInclude(JsonInclude.Include.NON_EMPTY)
public record ProblemResponse(String title, int status, String code, String detail, List<FieldErrorResponse> errors) {

    public static ProblemResponse of(ApiErrorCode code, List<FieldErrorResponse> errors) {
        return new ProblemResponse(code.title(), code.status().value(), code.name(), null, errors);
    }

    public ProblemResponse withDetail(String text) {
        return new ProblemResponse(title, status, code, text, errors);
    }
}
