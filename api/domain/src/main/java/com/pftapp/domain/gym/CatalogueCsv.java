package com.pftapp.domain.gym;

import com.pftapp.domain.onboarding.Equipment;

import java.util.Arrays;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import java.util.function.Function;

/** Reads catalogue rows: semicolon-separated columns, lists inside a column separated by |, # starts a comment. */
final class CatalogueCsv {

    private static final String HEADER = "id;slot;name_en;name_sr;primary;secondary;kind;load;equipment";
    private static final int COLUMNS = 9;

    private CatalogueCsv() {
    }

    static List<Exercise> rows(String csv) {
        return csv.lines()
                .filter(line -> !line.isBlank() && !line.startsWith("#") && !line.equals(HEADER))
                .map(CatalogueCsv::row)
                .toList();
    }

    private static Exercise row(String line) {
        String[] columns = line.split(";", -1);
        if (columns.length != COLUMNS) {
            throw new IllegalArgumentException("Expected " + COLUMNS + " columns: " + line);
        }
        return new Exercise(
                required(columns[0], line),
                Slot.valueOf(columns[1]),
                required(columns[2], line),
                required(columns[3], line),
                MuscleGroup.valueOf(columns[4]),
                set(columns[5], MuscleGroup.class, MuscleGroup::valueOf),
                MovementKind.valueOf(columns[6]),
                LoadType.valueOf(columns[7]),
                set(columns[8], Equipment.class, Equipment::valueOf));
    }

    private static String required(String value, String line) {
        if (value.isBlank()) {
            throw new IllegalArgumentException("Missing value: " + line);
        }
        return value.strip();
    }

    private static <E extends Enum<E>> Set<E> set(String column, Class<E> type, Function<String, E> parse) {
        EnumSet<E> values = EnumSet.noneOf(type);
        Arrays.stream(column.split("\\|")).filter(value -> !value.isBlank()).map(parse).forEach(values::add);
        return values;
    }
}
