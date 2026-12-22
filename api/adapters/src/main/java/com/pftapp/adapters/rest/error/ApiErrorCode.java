package com.pftapp.adapters.rest.error;

import org.springframework.http.HttpStatus;

/** The codes of the contract's Problem schema. The web app shows its own translated text for each. */
public enum ApiErrorCode {
    INVALID_INPUT(HttpStatus.BAD_REQUEST, "Some fields are missing or not valid"),
    EMAIL_TAKEN(HttpStatus.CONFLICT, "An account with this email already exists"),
    BAD_CREDENTIALS(HttpStatus.UNAUTHORIZED, "Email or password is incorrect"),
    TOO_MANY_ATTEMPTS(HttpStatus.TOO_MANY_REQUESTS, "Too many attempts. Try again in 15 minutes"),
    SESSION_EXPIRED(HttpStatus.UNAUTHORIZED, "Your session has ended. Log in again"),
    UNAUTHORIZED(HttpStatus.UNAUTHORIZED, "Log in first"),
    CONFIRMATION_MISMATCH(HttpStatus.BAD_REQUEST, "The email does not match your account"),
    STEP_MISSING(HttpStatus.CONFLICT, "An earlier step is not answered yet"),
    RULE_VIOLATION(HttpStatus.UNPROCESSABLE_CONTENT, "Some answers are not allowed"),
    SCHEDULE_CONFLICT(HttpStatus.UNPROCESSABLE_CONTENT, "These days are too close together"),
    WORKOUT_INVALID(HttpStatus.UNPROCESSABLE_CONTENT, "The workout has values that are not allowed"),
    WORKOUT_LOCKED(HttpStatus.CONFLICT, "The workout can no longer be changed"),
    NOT_FOUND(HttpStatus.NOT_FOUND, "Not found"),
    LOG_INVALID(HttpStatus.UNPROCESSABLE_CONTENT, "The day's values are not allowed"),
    SUGGESTION_CLOSED(HttpStatus.CONFLICT, "This suggestion can no longer be answered"),
    MEAL_INVALID(HttpStatus.UNPROCESSABLE_CONTENT, "The entry is not allowed"),
    SYNC_KEY_INVALID(HttpStatus.UNAUTHORIZED, "This step sync key no longer works. Make a new one in Profile."),
    SYNC_STEPS_INVALID(HttpStatus.BAD_REQUEST, "Steps must be a number from 0 to 100,000"),
    SYNC_DATE_OUT_OF_RANGE(HttpStatus.BAD_REQUEST, "The date must be today or up to 30 days back"),
    SYNC_RATE_LIMITED(HttpStatus.TOO_MANY_REQUESTS, "Too many step syncs. Try again later"),
    FOOD_ENERGY_MISMATCH(HttpStatus.BAD_REQUEST, "These numbers don't add up. Check them against the label."),
    BARCODE_TAKEN(HttpStatus.CONFLICT, "This barcode is already saved with another of your foods"),
    MY_FOODS_LIMIT(HttpStatus.BAD_REQUEST, "You have the most foods allowed (500)"),
    MY_FOOD_IN_USE(HttpStatus.CONFLICT, "This food is used in one of your meals"),
    PRODUCT_LOOKUP_UNAVAILABLE(HttpStatus.SERVICE_UNAVAILABLE, "Product lookup is busy. Try again in a minute, or photo the label."),
    PAID_FEATURE(HttpStatus.FORBIDDEN, "This is a paid feature"),
    AI_LIMIT_REACHED(HttpStatus.TOO_MANY_REQUESTS, "You used all of today's AI requests. Try again tomorrow"),
    AI_UNAVAILABLE(HttpStatus.SERVICE_UNAVAILABLE, "The AI is not available right now. Add the food by search.");

    private final HttpStatus status;
    private final String title;

    ApiErrorCode(HttpStatus status, String title) {
        this.status = status;
        this.title = title;
    }

    public HttpStatus status() {
        return status;
    }

    public String title() {
        return title;
    }
}
