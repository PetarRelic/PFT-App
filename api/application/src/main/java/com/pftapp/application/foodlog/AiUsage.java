package com.pftapp.application.foodlog;

/** What AI calls used: all input tokens, output tokens and the price in US dollars. */
public record AiUsage(long inputTokens, long outputTokens, double costUsd) {

    public static final AiUsage NONE = new AiUsage(0, 0, 0);

    public AiUsage plus(AiUsage other) {
        return new AiUsage(inputTokens + other.inputTokens, outputTokens + other.outputTokens, costUsd + other.costUsd);
    }
}
