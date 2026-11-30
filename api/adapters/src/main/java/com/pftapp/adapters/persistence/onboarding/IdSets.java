package com.pftapp.adapters.persistence.onboarding;

import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

/** Stores a set of catalogue ids (PRF-04e, PRF-04f) separated by commas. */
final class IdSets {

    private static final String SEPARATOR = ",";

    private IdSets() {
    }

    static String toColumn(Set<String> ids) {
        return ids.stream().sorted().collect(Collectors.joining(SEPARATOR));
    }

    static Set<String> fromColumn(String column) {
        if (column == null || column.isEmpty()) {
            return Set.of();
        }
        return Arrays.stream(column.split(SEPARATOR)).collect(Collectors.toSet());
    }
}
