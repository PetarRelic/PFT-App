package com.pftapp.adapters.rest.gym;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.pftapp.domain.gym.ExerciseSession;

import java.time.LocalDate;
import java.util.List;

/** GYM-03e: "Last time". */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ExerciseResultResponse(LocalDate date, List<SetDto> sets, Integer lastSetRir) {

    static ExerciseResultResponse from(ExerciseSession session) {
        return new ExerciseResultResponse(session.date(), session.sets().stream().map(SetDto::from).toList(),
                session.lastSetRir().isPresent() ? session.lastSetRir().getAsInt() : null);
    }
}
