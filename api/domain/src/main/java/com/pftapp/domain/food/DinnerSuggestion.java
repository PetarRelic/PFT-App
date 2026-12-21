package com.pftapp.domain.food;

import java.util.List;

/** The dinner helper's answer: what is left, and the dinners (SUGGESTIONS) or the top-up foods alone (LIGHT). */
public record DinnerSuggestion(DinnerStatus status, LeftForDinner left, boolean lowCarb, List<SuggestedDinner> dinners,
                               List<TopUp> light) {

    public DinnerSuggestion {
        dinners = List.copyOf(dinners);
        light = List.copyOf(light);
    }
}
