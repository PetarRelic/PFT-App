package com.pftapp.adapters.rest.progress;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.pftapp.application.progress.TopSetView;
import com.pftapp.domain.progress.Trend;

import static com.pftapp.adapters.rest.progress.Optionals.orNull;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record TopSetResponse(String exerciseId, String nameEn, String nameSr, boolean bodyweight, Double loadKg, int reps,
                             Trend trend) {

    static TopSetResponse from(TopSetView view) {
        return new TopSetResponse(view.set().exerciseId(), view.nameEn(), view.nameSr(), view.bodyweight(),
                orNull(view.set().loadKg()), view.set().reps(), view.set().trend());
    }
}
