package com.pftapp.adapters.rest.progress;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.pftapp.application.progress.CheckInView;
import com.pftapp.application.progress.NewWeight;
import com.pftapp.application.progress.SuggestedChange;
import com.pftapp.domain.progress.CheckInResult;

import java.time.LocalDate;
import java.util.List;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record CheckInResponse(LocalDate weekStart, CheckInResult result, List<Double> ratesPercent, Integer weighInsNeeded,
                              SuggestedChange suggestion, String answer, boolean waiting, NewWeight newWeight) {

    static CheckInResponse from(CheckInView view) {
        CheckInResult result = view.checkIn().result();
        return new CheckInResponse(
                view.weekStart(),
                result,
                view.checkIn().ratesPercent().isEmpty() ? null : view.checkIn().ratesPercent(),
                result == CheckInResult.INSUFFICIENT_DATA ? view.checkIn().weighInsNeeded() : null,
                view.suggestion().orElse(null),
                view.accepted().map(accepted -> accepted ? "ACCEPTED" : "DISMISSED").orElse(null),
                view.waiting(),
                view.newWeight().orElse(null));
    }
}
