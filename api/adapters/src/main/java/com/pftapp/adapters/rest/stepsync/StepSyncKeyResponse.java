package com.pftapp.adapters.rest.stepsync;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.pftapp.application.stepsync.StepSyncKeyView;

import java.time.Instant;
import java.util.Optional;

/** UI-11: whether I have a key, when it was made and when it last sent steps. Never the key. */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record StepSyncKeyResponse(boolean exists, Instant createdAt, Instant lastUsedAt) {

    static StepSyncKeyResponse from(Optional<StepSyncKeyView> view) {
        return view.map(key -> new StepSyncKeyResponse(true, key.createdAt(), key.lastUsedAt().orElse(null)))
                .orElseGet(() -> new StepSyncKeyResponse(false, null, null));
    }
}
