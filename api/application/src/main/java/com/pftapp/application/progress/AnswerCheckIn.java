package com.pftapp.application.progress;

import com.pftapp.application.account.UserId;

import java.time.LocalDate;

/** Accepts or dismisses the suggestion of the current check-in, once (PROG-04b to PROG-04d). */
public class AnswerCheckIn {

    private final ProgressData data;
    private final PlanChangeStore changes;

    public AnswerCheckIn(ProgressData data, PlanChangeStore changes) {
        this.data = data;
        this.changes = changes;
    }

    public CheckInView answer(UserId userId, LocalDate weekStart, boolean accept) {
        CheckInView open = data.checkIn(userId, data.load(userId))
                .filter(view -> view.weekStart().equals(weekStart))
                .filter(CheckInView::isOpen)
                .orElseThrow(SuggestionClosedException::new);
        SuggestedChange suggestion = open.suggestion().orElseThrow();
        changes.save(userId, PlanChange.answer(weekStart, suggestion.kcalChange(), suggestion.stepChange(), accept,
                data.clock().instant()));
        return data.checkIn(userId, data.load(userId)).orElseThrow();
    }
}
