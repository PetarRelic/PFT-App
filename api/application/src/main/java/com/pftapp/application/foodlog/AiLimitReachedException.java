package com.pftapp.application.foodlog;

/** AIL-8: the user made all of today's AI requests. */
public class AiLimitReachedException extends RuntimeException {

    public AiLimitReachedException() {
        super("Today's AI requests are used up");
    }
}
