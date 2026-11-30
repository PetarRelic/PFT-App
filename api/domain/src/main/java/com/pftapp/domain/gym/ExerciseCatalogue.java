package com.pftapp.domain.gym;

import com.pftapp.domain.onboarding.Equipment;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

/** The exercise catalogue (CAT-1), in file order, which is the order of preference within a slot (CAT-4). */
public final class ExerciseCatalogue {

    private static final String RESOURCE = "/catalogue/exercises.csv";

    private final List<Exercise> exercises;

    private ExerciseCatalogue(List<Exercise> exercises) {
        this.exercises = List.copyOf(exercises);
        refuseRepeatedIds();
    }

    public static ExerciseCatalogue standard() {
        try (InputStream in = ExerciseCatalogue.class.getResourceAsStream(RESOURCE)) {
            if (in == null) {
                throw new IllegalStateException("Missing " + RESOURCE);
            }
            return parse(new String(in.readAllBytes(), StandardCharsets.UTF_8));
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /** CAT-3: an unknown value, a missing name or a repeated id is refused. */
    public static ExerciseCatalogue parse(String csv) {
        return new ExerciseCatalogue(CatalogueCsv.rows(csv));
    }

    public List<Exercise> all() {
        return exercises;
    }

    public Optional<Exercise> find(String id) {
        return exercises.stream().filter(exercise -> exercise.id().equals(id)).findFirst();
    }

    /** CAT-4, GYM-01d: the exercises for a slot that the equipment allows, in order of preference. */
    public List<Exercise> availableFor(Slot slot, Set<Equipment> equipment) {
        return exercises.stream()
                .filter(exercise -> exercise.slot() == slot)
                .filter(exercise -> exercise.isAvailableWith(equipment))
                .toList();
    }

    private void refuseRepeatedIds() {
        Set<String> seen = new HashSet<>();
        for (Exercise exercise : exercises) {
            if (!seen.add(exercise.id())) {
                throw new IllegalArgumentException("Exercise id repeats: " + exercise.id());
            }
        }
    }
}
