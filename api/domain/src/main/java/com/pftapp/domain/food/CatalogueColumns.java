package com.pftapp.domain.food;

import java.util.Arrays;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import java.util.function.Function;

/** Shared parsing of catalogue files: semicolon-separated columns, lists inside a column separated by |. */
final class CatalogueColumns {

    private CatalogueColumns() {
    }

    static List<String> dataLines(String csv, String header) {
        return csv.lines()
                .filter(line -> !line.isBlank() && !line.startsWith("#") && !line.equals(header))
                .toList();
    }

    static String[] split(String line, int columns) {
        String[] values = line.split(";", -1);
        if (values.length != columns) {
            throw new IllegalArgumentException("Expected " + columns + " columns: " + line);
        }
        return values;
    }

    static String required(String value, String line) {
        if (value.isBlank()) {
            throw new IllegalArgumentException("Missing value: " + line);
        }
        return value.strip();
    }

    static List<String> list(String column) {
        return Arrays.stream(column.split("\\|")).map(String::strip).filter(value -> !value.isEmpty()).toList();
    }

    static <E extends Enum<E>> Set<E> enumSet(String column, Class<E> type, Function<String, E> parse) {
        EnumSet<E> values = EnumSet.noneOf(type);
        list(column).stream().map(parse).forEach(values::add);
        return values;
    }

    static double number(String value, String line) {
        try {
            double number = Double.parseDouble(required(value, line));
            if (number < 0) {
                throw new IllegalArgumentException("Negative value: " + line);
            }
            return number;
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("Not a number: " + line, e);
        }
    }
}
