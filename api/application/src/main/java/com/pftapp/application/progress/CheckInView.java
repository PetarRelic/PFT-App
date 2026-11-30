package com.pftapp.application.progress;

import com.pftapp.domain.progress.CheckIn;

import java.time.LocalDate;
import java.util.Optional;

/**
 * The check-in of the last finished week (PROG-04, CHK): the result, the suggestion when there is one, the answer once
 * given, whether a recent change is still being given two weeks (CHK-5), and a CHK-7 weight update in that week.
 */
public record CheckInView(LocalDate weekStart, CheckIn checkIn, boolean waiting, Optional<SuggestedChange> suggestion,
                          Optional<Boolean> accepted, Optional<NewWeight> newWeight) {

    boolean isOpen() {
        return suggestion.isPresent() && accepted.isEmpty();
    }
}
