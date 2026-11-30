package com.pftapp.domain.food;

import java.util.List;

/** SUG-3 to SUG-6: up to 5 suggestions, all meals of the type, and what to show when nothing matches. */
public record Suggestions(List<SuggestedMeal> top, List<SuggestedMeal> all, boolean noMatch,
                          List<SuggestedMeal> closest, boolean dislikesRemovedSome) {

    public Suggestions {
        top = List.copyOf(top);
        all = List.copyOf(all);
        closest = List.copyOf(closest);
    }
}
