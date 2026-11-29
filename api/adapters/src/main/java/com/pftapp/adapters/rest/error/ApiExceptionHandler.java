package com.pftapp.adapters.rest.error;

import com.pftapp.application.account.AccountNotFoundException;
import com.pftapp.application.account.BadCredentialsException;
import com.pftapp.application.account.ConfirmationMismatchException;
import com.pftapp.application.account.EmailTakenException;
import com.pftapp.application.account.InputProblem;
import com.pftapp.application.account.InvalidInputException;
import com.pftapp.application.account.TooManyAttemptsException;
import com.pftapp.application.onboarding.RuleViolationException;
import com.pftapp.application.onboarding.StepMissingException;
import com.pftapp.application.session.SessionExpiredException;
import com.pftapp.domain.profile.FieldRange;
import com.pftapp.domain.profile.ProfileField;
import com.pftapp.domain.profile.ValidationError;
import com.pftapp.domain.profile.ValidationErrorCode;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.List;
import java.util.Optional;

/** Turns use case exceptions into the contract's problem responses. */
@RestControllerAdvice
public class ApiExceptionHandler {

    @ExceptionHandler(InvalidInputException.class)
    ResponseEntity<ProblemResponse> invalidInput(InvalidInputException e) {
        return problem(ApiErrorCode.INVALID_INPUT, e.problems().stream().map(ApiExceptionHandler::fieldError).toList());
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<ProblemResponse> unreadable() {
        return problem(ApiErrorCode.INVALID_INPUT, List.of());
    }

    @ExceptionHandler(EmailTakenException.class)
    ResponseEntity<ProblemResponse> emailTaken() {
        return problem(ApiErrorCode.EMAIL_TAKEN, List.of());
    }

    @ExceptionHandler(BadCredentialsException.class)
    ResponseEntity<ProblemResponse> badCredentials() {
        return problem(ApiErrorCode.BAD_CREDENTIALS, List.of());
    }

    @ExceptionHandler(TooManyAttemptsException.class)
    ResponseEntity<ProblemResponse> tooManyAttempts(TooManyAttemptsException e) {
        long seconds = Math.max(1, e.retryAfter().toSeconds());
        return ResponseEntity.status(ApiErrorCode.TOO_MANY_ATTEMPTS.status())
                .header(HttpHeaders.RETRY_AFTER, Long.toString(seconds))
                .contentType(MediaType.APPLICATION_PROBLEM_JSON)
                .body(ProblemResponse.of(ApiErrorCode.TOO_MANY_ATTEMPTS, List.of()));
    }

    @ExceptionHandler(SessionExpiredException.class)
    ResponseEntity<ProblemResponse> sessionExpired() {
        return problem(ApiErrorCode.SESSION_EXPIRED, List.of());
    }

    @ExceptionHandler(AccountNotFoundException.class)
    ResponseEntity<ProblemResponse> accountNotFound() {
        return problem(ApiErrorCode.UNAUTHORIZED, List.of());
    }

    @ExceptionHandler(ConfirmationMismatchException.class)
    ResponseEntity<ProblemResponse> confirmationMismatch() {
        return problem(ApiErrorCode.CONFIRMATION_MISMATCH, List.of());
    }

    @ExceptionHandler(StepMissingException.class)
    ResponseEntity<ProblemResponse> stepMissing() {
        return problem(ApiErrorCode.STEP_MISSING, List.of());
    }

    @ExceptionHandler(RuleViolationException.class)
    ResponseEntity<ProblemResponse> ruleViolation(RuleViolationException e) {
        List<FieldErrorResponse> errors = e.errors().stream().map(error -> fieldError(error, e)).toList();
        return problem(ApiErrorCode.RULE_VIOLATION, errors);
    }

    private static ResponseEntity<ProblemResponse> problem(ApiErrorCode code, List<FieldErrorResponse> errors) {
        return ResponseEntity.status(code.status())
                .contentType(MediaType.APPLICATION_PROBLEM_JSON)
                .body(ProblemResponse.of(code, errors));
    }

    private static FieldErrorResponse fieldError(InputProblem problem) {
        return new FieldErrorResponse(problem.kind().name(), problem.field(),
                problem.min().isPresent() ? (double) problem.min().getAsInt() : null,
                problem.max().isPresent() ? (double) problem.max().getAsInt() : null);
    }

    private static FieldErrorResponse fieldError(ValidationError error, RuleViolationException violation) {
        if (error.code() == ValidationErrorCode.GOAL_TOO_LOW) {
            Double lowest = violation.lowestGoalWeightKg().isPresent() ? violation.lowestGoalWeightKg().getAsDouble() : null;
            return new FieldErrorResponse(error.code().name(), "goalWeightKg", lowest, null);
        }
        Optional<FieldRange> range = error.field().flatMap(ProfileField::range);
        return new FieldErrorResponse(
                error.code().name(),
                error.field().map(RequestFieldNames::of).orElse(null),
                range.map(FieldRange::min).orElse(null),
                range.map(FieldRange::max).orElse(null));
    }
}
