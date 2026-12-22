package com.pftapp.adapters.rest.error;

import com.pftapp.application.account.AccountNotFoundException;
import com.pftapp.application.account.BadCredentialsException;
import com.pftapp.application.account.ConfirmationMismatchException;
import com.pftapp.application.account.EmailTakenException;
import com.pftapp.application.account.InputProblem;
import com.pftapp.application.account.InvalidInputException;
import com.pftapp.application.account.TooManyAttemptsException;
import com.pftapp.application.foodlog.AiLimitReachedException;
import com.pftapp.application.foodlog.AiUnavailableException;
import com.pftapp.application.foodlog.PaidFeatureException;
import com.pftapp.application.gym.ScheduleConflictException;
import com.pftapp.application.gym.WorkoutInvalidException;
import com.pftapp.application.gym.WorkoutLockedException;
import com.pftapp.application.gym.WorkoutNotFoundException;
import com.pftapp.application.meals.BarcodeTakenException;
import com.pftapp.application.meals.FoodEnergyMismatchException;
import com.pftapp.application.meals.MealInvalidException;
import com.pftapp.application.meals.MealItemNotFoundException;
import com.pftapp.application.meals.MyFoodInUseException;
import com.pftapp.application.meals.MyFoodsLimitException;
import com.pftapp.application.onboarding.RuleViolationException;
import com.pftapp.application.onboarding.StepMissingException;
import com.pftapp.application.progress.LogInvalidException;
import com.pftapp.application.progress.SuggestionClosedException;
import com.pftapp.application.scan.ProductLookupUnavailableException;
import com.pftapp.application.session.SessionExpiredException;
import com.pftapp.application.stepsync.StepSyncKeyInvalidException;
import com.pftapp.application.stepsync.SyncDateOutOfRangeException;
import com.pftapp.application.stepsync.SyncRateLimitedException;
import com.pftapp.application.stepsync.SyncStepsInvalidException;
import com.pftapp.domain.gym.WorkoutProblem;
import com.pftapp.domain.profile.FieldRange;
import com.pftapp.domain.profile.ProfileField;
import com.pftapp.domain.profile.ValidationError;
import com.pftapp.domain.profile.ValidationErrorCode;
import com.pftapp.domain.progress.LogField;
import com.pftapp.domain.progress.LogProblem;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.util.List;
import java.util.Optional;

/** Turns use case exceptions into the contract's problem responses. */
@RestControllerAdvice
public class ApiExceptionHandler {

    private static final Logger LOG = LoggerFactory.getLogger(ApiExceptionHandler.class);

    @ExceptionHandler(InvalidInputException.class)
    ResponseEntity<ProblemResponse> invalidInput(InvalidInputException e) {
        return problem(ApiErrorCode.INVALID_INPUT, e.problems().stream().map(ApiExceptionHandler::fieldError).toList());
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<ProblemResponse> unreadable() {
        return problem(ApiErrorCode.INVALID_INPUT, List.of());
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    ResponseEntity<ProblemResponse> badParameter(MethodArgumentTypeMismatchException e) {
        return problem(ApiErrorCode.INVALID_INPUT, List.of(new FieldErrorResponse("FORMAT", e.getName(), null, null)));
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

    @ExceptionHandler(ScheduleConflictException.class)
    ResponseEntity<ProblemResponse> scheduleConflict(ScheduleConflictException e) {
        return problem(ApiErrorCode.SCHEDULE_CONFLICT, e.conflicts().stream()
                .map(conflict -> FieldErrorResponse.withDays(conflict.reason().name(), "trainingDays", conflict.days()))
                .toList());
    }

    @ExceptionHandler(WorkoutInvalidException.class)
    ResponseEntity<ProblemResponse> workoutInvalid(WorkoutInvalidException e) {
        return problem(ApiErrorCode.WORKOUT_INVALID, e.problems().stream().map(ApiExceptionHandler::fieldError).toList());
    }

    @ExceptionHandler(WorkoutLockedException.class)
    ResponseEntity<ProblemResponse> workoutLocked() {
        return problem(ApiErrorCode.WORKOUT_LOCKED, List.of());
    }

    @ExceptionHandler(WorkoutNotFoundException.class)
    ResponseEntity<ProblemResponse> workoutNotFound() {
        return problem(ApiErrorCode.NOT_FOUND, List.of());
    }

    @ExceptionHandler(LogInvalidException.class)
    ResponseEntity<ProblemResponse> logInvalid(LogInvalidException e) {
        return problem(ApiErrorCode.LOG_INVALID, e.problems().stream().map(ApiExceptionHandler::fieldError).toList());
    }

    @ExceptionHandler(SuggestionClosedException.class)
    ResponseEntity<ProblemResponse> suggestionClosed() {
        return problem(ApiErrorCode.SUGGESTION_CLOSED, List.of());
    }

    @ExceptionHandler(MealInvalidException.class)
    ResponseEntity<ProblemResponse> mealInvalid(MealInvalidException e) {
        return problem(ApiErrorCode.MEAL_INVALID, e.problems().stream()
                .map(problem -> new FieldErrorResponse(problem.rule().name(), problem.field(), null, null))
                .toList());
    }

    @ExceptionHandler(MealItemNotFoundException.class)
    ResponseEntity<ProblemResponse> mealItemNotFound() {
        return problem(ApiErrorCode.NOT_FOUND, List.of());
    }

    @ExceptionHandler(FoodEnergyMismatchException.class)
    ResponseEntity<ProblemResponse> foodEnergyMismatch() {
        return problem(ApiErrorCode.FOOD_ENERGY_MISMATCH, List.of());
    }

    @ExceptionHandler(BarcodeTakenException.class)
    ResponseEntity<ProblemResponse> barcodeTaken() {
        return problem(ApiErrorCode.BARCODE_TAKEN, List.of());
    }

    @ExceptionHandler(MyFoodsLimitException.class)
    ResponseEntity<ProblemResponse> myFoodsLimit() {
        return problem(ApiErrorCode.MY_FOODS_LIMIT, List.of());
    }

    /** UFD-4a: detail names the meals that use the food. */
    @ExceptionHandler(MyFoodInUseException.class)
    ResponseEntity<ProblemResponse> myFoodInUse(MyFoodInUseException e) {
        return ResponseEntity.status(ApiErrorCode.MY_FOOD_IN_USE.status())
                .contentType(MediaType.APPLICATION_PROBLEM_JSON)
                .body(ProblemResponse.of(ApiErrorCode.MY_FOOD_IN_USE, List.of()).withDetail(String.join(", ", e.mealNames())));
    }

    @ExceptionHandler(ProductLookupUnavailableException.class)
    ResponseEntity<ProblemResponse> productLookupUnavailable() {
        return problem(ApiErrorCode.PRODUCT_LOOKUP_UNAVAILABLE, List.of());
    }

    /** ENT-2. */
    @ExceptionHandler(PaidFeatureException.class)
    ResponseEntity<ProblemResponse> paidFeature() {
        return problem(ApiErrorCode.PAID_FEATURE, List.of());
    }

    /** AIL-8. */
    @ExceptionHandler(AiLimitReachedException.class)
    ResponseEntity<ProblemResponse> aiLimitReached() {
        return problem(ApiErrorCode.AI_LIMIT_REACHED, List.of());
    }

    @ExceptionHandler(AiUnavailableException.class)
    ResponseEntity<ProblemResponse> aiUnavailable() {
        return problem(ApiErrorCode.AI_UNAVAILABLE, List.of());
    }

    /** SYNC-10, SYNC-11b: refused step syncs are logged with the reason only, never the key or the steps. */
    @ExceptionHandler(StepSyncKeyInvalidException.class)
    ResponseEntity<ProblemResponse> syncKeyInvalid() {
        return refusedSync(ApiErrorCode.SYNC_KEY_INVALID);
    }

    @ExceptionHandler(SyncStepsInvalidException.class)
    ResponseEntity<ProblemResponse> syncStepsInvalid() {
        return refusedSync(ApiErrorCode.SYNC_STEPS_INVALID);
    }

    @ExceptionHandler(SyncDateOutOfRangeException.class)
    ResponseEntity<ProblemResponse> syncDateOutOfRange() {
        return refusedSync(ApiErrorCode.SYNC_DATE_OUT_OF_RANGE);
    }

    @ExceptionHandler(SyncRateLimitedException.class)
    ResponseEntity<ProblemResponse> syncRateLimited(SyncRateLimitedException e) {
        LOG.warn("Step sync refused: {}", ApiErrorCode.SYNC_RATE_LIMITED);
        long seconds = Math.max(1, e.retryAfter().toSeconds());
        return ResponseEntity.status(ApiErrorCode.SYNC_RATE_LIMITED.status())
                .header(HttpHeaders.RETRY_AFTER, Long.toString(seconds))
                .contentType(MediaType.APPLICATION_PROBLEM_JSON)
                .body(ProblemResponse.of(ApiErrorCode.SYNC_RATE_LIMITED, List.of()));
    }

    private static ResponseEntity<ProblemResponse> refusedSync(ApiErrorCode code) {
        LOG.warn("Step sync refused: {}", code);
        return problem(code, List.of());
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

    private static FieldErrorResponse fieldError(WorkoutProblem problem) {
        String field = problem.exerciseIndex().isPresent() ? "exercises[" + problem.exerciseIndex().getAsInt() + "]" : null;
        return new FieldErrorResponse(problem.code().name(), field, null, null);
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

    private static FieldErrorResponse fieldError(LogProblem problem) {
        return switch (problem.rule()) {
            case OUT_OF_RANGE -> {
                LogField field = problem.field().orElseThrow();
                yield new FieldErrorResponse(problem.rule().name(), RequestFieldNames.of(field), field.min(), field.max());
            }
            case DATE_OUT_OF_RANGE -> new FieldErrorResponse(problem.rule().name(), "date", null, null);
            case NOTHING_TO_SAVE -> new FieldErrorResponse(problem.rule().name(), null, null, null);
        };
    }
}
