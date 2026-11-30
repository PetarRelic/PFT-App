package com.pftapp.domain.gym;

import java.util.EnumMap;
import java.util.List;
import java.util.Map;

/** EXP-5: weekly sets per muscle group. A compound counts fully for its primary group and half for each secondary. */
public final class WeeklyVolume {

    private static final double SECONDARY_SHARE = 0.5;

    private final Map<MuscleGroup, Double> sets = new EnumMap<>(MuscleGroup.class);

    private WeeklyVolume() {
    }

    public static WeeklyVolume of(List<PlannedSession> sessions) {
        WeeklyVolume volume = new WeeklyVolume();
        sessions.stream().flatMap(session -> session.exercises().stream()).forEach(volume::add);
        return volume;
    }

    public double sets(MuscleGroup group) {
        return sets.getOrDefault(group, 0.0);
    }

    private void add(PlannedExercise planned) {
        Exercise exercise = planned.exercise();
        int count = planned.prescription().sets();
        sets.merge(exercise.primary(), (double) count, Double::sum);
        if (exercise.kind() == MovementKind.COMPOUND) {
            exercise.secondary().forEach(group -> sets.merge(group, count * SECONDARY_SHARE, Double::sum));
        }
    }
}
