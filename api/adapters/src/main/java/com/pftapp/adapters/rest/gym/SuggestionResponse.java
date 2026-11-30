package com.pftapp.adapters.rest.gym;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.pftapp.domain.gym.Suggestion;
import com.pftapp.domain.gym.SuggestionReason;

import java.util.List;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record SuggestionResponse(Double loadKg, List<Integer> targetReps, SuggestionReason reason) {

    static SuggestionResponse from(Suggestion suggestion) {
        return new SuggestionResponse(suggestion.loadKg().isPresent() ? suggestion.loadKg().getAsDouble() : null,
                suggestion.targetReps(), suggestion.reason());
    }
}
