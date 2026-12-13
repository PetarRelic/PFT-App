package com.pftapp.domain.scan;

import java.util.EnumMap;
import java.util.Map;
import java.util.OptionalDouble;
import java.util.Set;

/** SCN-3: the values found on a label, per 100 g. A field that is missing was not found. */
public record LabelReading(Map<LabelField, Double> values) {

    public LabelReading {
        values = values.isEmpty() ? Map.of() : Map.copyOf(new EnumMap<>(values));
    }

    public OptionalDouble value(LabelField field) {
        Double value = values.get(field);
        return value == null ? OptionalDouble.empty() : OptionalDouble.of(value);
    }

    public Set<LabelField> found() {
        return values.keySet();
    }
}
