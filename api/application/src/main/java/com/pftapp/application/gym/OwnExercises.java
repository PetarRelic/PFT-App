package com.pftapp.application.gym;

import com.pftapp.application.account.InputProblem;
import com.pftapp.application.account.InvalidInputException;
import com.pftapp.application.account.UserId;
import com.pftapp.domain.gym.ExerciseHistory;
import com.pftapp.domain.gym.ExerciseSession;

import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Stream;

/** GYM-07b, GYM-07c, GYM-07e: the exercises to pick from in an own workout, own exercises, and last results. */
public class OwnExercises {

    private static final int MAX_NAME_LENGTH = 60;

    private final GymData data;
    private final OwnExerciseStore store;
    private final WorkoutStore workouts;

    public OwnExercises(GymData data, OwnExerciseStore store, WorkoutStore workouts) {
        this.data = data;
        this.store = store;
        this.workouts = workouts;
    }

    /** The catalogue in its order, then the user's own exercises. */
    public List<ExerciseItem> list(UserId userId) {
        data.requireAccount(userId);
        Stream<ExerciseItem> catalogue = data.catalogue().all().stream()
                .map(exercise -> new ExerciseItem(exercise.id(), exercise.nameEn(), exercise.nameSr(), exercise.isBodyweight(), false));
        Stream<ExerciseItem> own = store.all(userId).stream().map(OwnExercises::item);
        return Stream.concat(catalogue, own).toList();
    }

    /** GYM-07c: a name that already exists (ignoring case) gives the existing exercise. */
    public ExerciseItem createOwn(UserId userId, String name, boolean bodyweight) {
        data.requireAccount(userId);
        String trimmed = name == null ? "" : name.strip();
        if (trimmed.isEmpty() || trimmed.length() > MAX_NAME_LENGTH) {
            throw new InvalidInputException(List.of(InputProblem.length("name", 1, MAX_NAME_LENGTH)));
        }
        Optional<OwnExercise> existing = store.all(userId).stream()
                .filter(own -> own.name().toLowerCase(Locale.ROOT).equals(trimmed.toLowerCase(Locale.ROOT)))
                .findFirst();
        if (existing.isPresent()) {
            return item(existing.get());
        }
        OwnExercise created = new OwnExercise(UUID.randomUUID(), trimmed, bodyweight);
        store.save(userId, created);
        return item(created);
    }

    /** GYM-03e, GYM-07e. */
    public Optional<ExerciseSession> lastResult(UserId userId, String exerciseId) {
        data.requireAccount(userId);
        return new ExerciseHistory(workouts.all(userId)).lastResult(exerciseId);
    }

    private static ExerciseItem item(OwnExercise own) {
        return new ExerciseItem(own.exerciseId(), own.name(), own.name(), own.bodyweight(), true);
    }
}
