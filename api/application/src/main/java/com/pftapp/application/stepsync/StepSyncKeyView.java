package com.pftapp.application.stepsync;

import java.time.Instant;
import java.util.Optional;

/** What Profile shows about my key: when it was made and when it last sent steps, never the key (UI-11). */
public record StepSyncKeyView(Instant createdAt, Optional<Instant> lastUsedAt) {
}
