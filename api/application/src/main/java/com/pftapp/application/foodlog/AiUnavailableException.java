package com.pftapp.application.foodlog;

/** AIL-8: the AI service failed, timed out, gave an unusable answer or is not set up. */
public class AiUnavailableException extends RuntimeException {

    private final transient AiUsage usage;

    /** @param reason never holds the user's text */
    public AiUnavailableException(String reason, AiUsage usage) {
        super(reason);
        this.usage = usage;
    }

    /** What the failed call still cost. */
    public AiUsage usage() {
        return usage;
    }
}
