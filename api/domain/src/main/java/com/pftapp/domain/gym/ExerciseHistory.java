package com.pftapp.domain.gym;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.TreeSet;
import java.util.stream.Stream;

/** Every logged session of each exercise, oldest first, from a user's workouts (GYM-03e, GYM-04, GYM-07f). */
public final class ExerciseHistory {

    private static final Comparator<Workout> OLDEST_FIRST =
            Comparator.comparing(Workout::date).thenComparing(Workout::finishedAt);

    private final List<Workout> workouts;

    public ExerciseHistory(List<Workout> workouts) {
        this.workouts = workouts.stream().sorted(OLDEST_FIRST).toList();
    }

    /** Sessions that drive progression: not in a deload week, not skipped. */
    public List<ExerciseSession> counted(String exerciseId) {
        return sessions(exerciseId, workouts.stream().filter(Workout::countsForProgression)).toList();
    }

    /** Counted sessions after one day and before another, both excluded. */
    public List<ExerciseSession> countedBetween(String exerciseId, LocalDate after, LocalDate before) {
        return counted(exerciseId).stream()
                .filter(session -> session.date().isAfter(after) && session.date().isBefore(before))
                .toList();
    }

    /** GYM-03e: the latest session of any kind that was not skipped. */
    public Optional<ExerciseSession> lastResult(String exerciseId) {
        return sessions(exerciseId, workouts.stream()).reduce((first, second) -> second);
    }

    public Set<String> exerciseIds() {
        Set<String> ids = new TreeSet<>();
        workouts.forEach(workout -> workout.exercises().forEach(logged -> ids.add(logged.exerciseId())));
        return ids;
    }

    private static Stream<ExerciseSession> sessions(String exerciseId, Stream<Workout> source) {
        return source.flatMap(workout -> workout.exercises().stream()
                .filter(logged -> logged.exerciseId().equals(exerciseId) && !logged.skipped())
                .map(logged -> logged.asSession(workout)));
    }
}
