package com.pftapp.domain.gym;

import com.pftapp.domain.profile.Experience;

import java.time.DayOfWeek;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/**
 * GYM-01h (EXP-5): one set at a time is added to a major group's first exercise of the week while the group is
 * below its weekly range (up to 5 sets), or taken from its last exercise while above (down to 1 set).
 */
final class VolumeCheck {

    private static final int MAX_SETS = 5;
    private static final int MIN_SETS = 1;

    private record WeeklyRange(int min, int max) {

        static WeeklyRange of(Experience experience) {
            return switch (experience) {
                case BEGINNER -> new WeeklyRange(8, 10);
                case INTERMEDIATE -> new WeeklyRange(10, 14);
                case ADVANCED -> new WeeklyRange(12, 18);
            };
        }

        boolean isAbove(double sets) {
            return sets > max;
        }

        boolean isBelow(double sets) {
            return sets < min;
        }
    }

    private record Position(DayOfWeek day, int exercise) {
    }

    private final Map<DayOfWeek, PlannedSession> sessions;
    private final WeeklyRange range;

    private VolumeCheck(Map<DayOfWeek, PlannedSession> sessions, Experience experience) {
        this.sessions = new EnumMap<>(sessions);
        this.range = WeeklyRange.of(experience);
    }

    static WeekPlan balance(Map<DayOfWeek, PlannedSession> sessions, Experience experience) {
        VolumeCheck check = new VolumeCheck(sessions, experience);
        MuscleGroup.MAJOR.forEach(check::bringIntoRange);
        return new WeekPlan(check.sessions, check.groupsOutOfRange());
    }

    private void bringIntoRange(MuscleGroup group) {
        while (range.isBelow(volume(group))) {
            Optional<Position> first = positionsOf(group, planned -> planned.prescription().sets() < MAX_SETS).stream().findFirst();
            if (first.isEmpty()) {
                return;
            }
            changeSets(first.get(), +1);
        }
        while (range.isAbove(volume(group))) {
            List<Position> candidates = positionsOf(group, planned -> planned.prescription().sets() > MIN_SETS);
            if (candidates.isEmpty()) {
                return;
            }
            changeSets(candidates.getLast(), -1);
        }
    }

    private double volume(MuscleGroup group) {
        return WeeklyVolume.of(List.copyOf(sessions.values())).sets(group);
    }

    private List<Position> positionsOf(MuscleGroup group, java.util.function.Predicate<PlannedExercise> canChange) {
        List<Position> positions = new ArrayList<>();
        sessions.forEach((day, session) -> session.exercises().stream()
                .filter(planned -> planned.exercise().primary() == group)
                .filter(canChange)
                .forEach(planned -> positions.add(new Position(day, planned.position()))));
        return positions;
    }

    private void changeSets(Position position, int change) {
        PlannedSession session = sessions.get(position.day());
        int current = session.exercises().get(position.exercise() - 1).prescription().sets();
        sessions.put(position.day(), session.withSets(position.exercise(), current + change));
    }

    private Set<MuscleGroup> groupsOutOfRange() {
        Set<MuscleGroup> flags = EnumSet.noneOf(MuscleGroup.class);
        for (MuscleGroup group : MuscleGroup.MAJOR) {
            double sets = volume(group);
            if (range.isBelow(sets) || range.isAbove(sets)) {
                flags.add(group);
            }
        }
        return flags;
    }
}
