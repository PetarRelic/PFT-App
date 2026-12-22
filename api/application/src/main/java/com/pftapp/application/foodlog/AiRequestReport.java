package com.pftapp.application.foodlog;

import java.time.Duration;
import java.util.UUID;

/** What is logged about a request for a draft (Guardrails). It has no user id and no meal text on purpose. */
public record AiRequestReport(UUID requestId, String model, boolean cacheHit, int calls, AiUsage usage,
                              AiOutcome outcome, Duration latency) {
}
