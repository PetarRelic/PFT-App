package com.pftapp.adapters.persistence.onboarding;

import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

/** Stores a set of enum values as their names separated by commas. */
final class EnumSets {

    private static final String SEPARATOR = ",";

    private EnumSets() {
    }

    static String toColumn(Set<? extends Enum<?>> values) {
        return values.stream().map(Enum::name).sorted().collect(Collectors.joining(SEPARATOR));
    }

    static <E extends Enum<E>> Set<E> fromColumn(String column, Class<E> type) {
        if (column == null || column.isEmpty()) {
            return Set.of();
        }
        return Arrays.stream(column.split(SEPARATOR)).map(name -> Enum.valueOf(type, name)).collect(Collectors.toSet());
    }
}
