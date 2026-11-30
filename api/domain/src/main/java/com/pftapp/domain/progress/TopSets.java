package com.pftapp.domain.progress;

import com.pftapp.domain.gym.LoggedExercise;
import com.pftapp.domain.gym.SetResult;
import com.pftapp.domain.gym.Workout;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Predicate;

/**
 * PROG-03d: the best set of the up to 3 exercises with the most sets in a week, each with its trend against the best
 * set of the latest earlier week in which it was done. The best set is the heaviest, then the most reps at that weight.
 */
public class TopSets {

    private static final int SHOWN = 3;
    private static final Comparator<SetResult> BEST_LAST = Comparator
            .comparingDouble((SetResult set) -> set.loadKg().orElse(0))
            .thenComparingInt(SetResult::reps);

    public List<TopSet> of(List<Workout> week, List<Workout> earlier) {
        Map<String, List<SetResult>> setsByExercise = setsByExercise(week);
        return setsByExercise.entrySet().stream()
                .sorted(Comparator.comparingInt((Map.Entry<String, List<SetResult>> entry) -> entry.getValue().size()).reversed())
                .limit(SHOWN)
                .map(entry -> topSet(entry.getKey(), best(entry.getValue()), earlier))
                .toList();
    }

    private static TopSet topSet(String exerciseId, SetResult best, List<Workout> earlier) {
        Trend trend = previousBest(exerciseId, earlier).map(previous -> trend(best, previous)).orElse(Trend.NEW);
        return new TopSet(exerciseId, best.loadKg(), best.reps(), trend);
    }

    private static Optional<SetResult> previousBest(String exerciseId, List<Workout> earlier) {
        Optional<LocalDate> latestWeek = earlier.stream()
                .filter(workout -> workout.exercises().stream().anyMatch(done(exerciseId)))
                .map(workout -> Weeks.mondayOf(workout.date()))
                .max(Comparator.naturalOrder());
        return latestWeek.map(monday -> best(setsByExercise(earlier.stream()
                .filter(workout -> Weeks.mondayOf(workout.date()).equals(monday))
                .toList()).get(exerciseId)));
    }

    private static Trend trend(SetResult now, SetResult before) {
        int comparison = BEST_LAST.compare(now, before);
        if (comparison > 0) {
            return Trend.UP;
        }
        return comparison < 0 ? Trend.DOWN : Trend.SAME;
    }

    /** Sets of the exercises that were not skipped, in the order the exercises first appear. */
    private static Map<String, List<SetResult>> setsByExercise(List<Workout> workouts) {
        Map<String, List<SetResult>> sets = new LinkedHashMap<>();
        workouts.stream()
                .sorted(Comparator.comparing(Workout::date).thenComparing(Workout::finishedAt))
                .flatMap(workout -> workout.exercises().stream())
                .filter(exercise -> !exercise.skipped() && !exercise.sets().isEmpty())
                .forEach(exercise -> sets.computeIfAbsent(exercise.exerciseId(), id -> new ArrayList<>())
                        .addAll(exercise.sets()));
        return sets;
    }

    private static Predicate<LoggedExercise> done(String exerciseId) {
        return exercise -> exercise.exerciseId().equals(exerciseId) && !exercise.skipped() && !exercise.sets().isEmpty();
    }

    private static SetResult best(List<SetResult> sets) {
        return sets.stream().max(BEST_LAST).orElseThrow();
    }
}
