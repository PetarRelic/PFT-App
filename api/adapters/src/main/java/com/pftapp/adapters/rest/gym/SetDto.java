package com.pftapp.adapters.rest.gym;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.pftapp.domain.gym.SetResult;

import java.util.OptionalDouble;

/** A set: weight (none for body-weight exercises) and reps (GYM-03f). */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record SetDto(Double loadKg, Integer reps) {

    static SetDto from(SetResult set) {
        return new SetDto(set.loadKg().isPresent() ? set.loadKg().getAsDouble() : null, set.reps());
    }

    SetResult toDomain() {
        return new SetResult(loadKg == null ? OptionalDouble.empty() : OptionalDouble.of(loadKg), reps);
    }
}
