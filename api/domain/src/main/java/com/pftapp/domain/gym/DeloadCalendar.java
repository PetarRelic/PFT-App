package com.pftapp.domain.gym;

import com.pftapp.domain.profile.Experience;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.time.temporal.TemporalAdjusters;

/**
 * Week numbers (GYM-01g) and deload weeks (PRG-6, GYM-04e), worked out week by week from week 1 (DAT-5).
 * A week is a deload when it is the 6th of a cycle for intermediate and advanced lifters, or when 2 or more
 * exercises were stalled before it started. After a deload the cycle and the stall history start again.
 */
public final class DeloadCalendar {

    private static final int CYCLE_WEEKS = 6;
    private static final int STALLED_EXERCISES_FOR_DELOAD = 2;

    private final Experience experience;
    private final LocalDate firstMonday;
    private final ExerciseHistory history;

    public DeloadCalendar(Experience experience, LocalDate planDate, ExerciseHistory history) {
        this.experience = experience;
        this.firstMonday = mondayOf(planDate);
        this.history = history;
    }

    public static LocalDate mondayOf(LocalDate date) {
        return date.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
    }

    /** Week 1 holds the plan date; dates before it count as week 1. */
    public int weekNumber(LocalDate date) {
        long weeks = ChronoUnit.WEEKS.between(firstMonday, mondayOf(date));
        return (int) Math.max(0, weeks) + 1;
    }

    public boolean isDeloadWeek(LocalDate date) {
        LocalDate target = mondayOf(date);
        if (target.isBefore(firstMonday)) {
            return false;
        }
        int cycleWeek = 1;
        LocalDate lastDeloadEnd = firstMonday.minusDays(1);
        for (LocalDate monday = firstMonday; ; monday = monday.plusWeeks(1)) {
            boolean deload = isPlannedDeload(cycleWeek) || stalledExercises(lastDeloadEnd, monday) >= STALLED_EXERCISES_FOR_DELOAD;
            if (monday.equals(target)) {
                return deload;
            }
            if (deload) {
                lastDeloadEnd = monday.plusDays(6);
                cycleWeek = 1;
            } else {
                cycleWeek++;
            }
        }
    }

    private boolean isPlannedDeload(int cycleWeek) {
        return experience != Experience.BEGINNER && cycleWeek == CYCLE_WEEKS;
    }

    private long stalledExercises(LocalDate after, LocalDate before) {
        return history.exerciseIds().stream()
                .filter(id -> Progression.isStalled(history.countedBetween(id, after, before)))
                .count();
    }
}
