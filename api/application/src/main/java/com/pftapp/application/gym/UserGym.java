package com.pftapp.application.gym;

import com.pftapp.domain.gym.DeloadCalendar;
import com.pftapp.domain.gym.ExerciseCatalogue;
import com.pftapp.domain.gym.ExerciseHistory;
import com.pftapp.domain.gym.WeekPlan;
import com.pftapp.domain.gym.WeekPlanner;
import com.pftapp.domain.gym.WeeklySplit;
import com.pftapp.domain.gym.Workout;
import com.pftapp.domain.onboarding.Answers;
import com.pftapp.domain.onboarding.TrainingChoice;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** One user's plan inputs: training answers, schedule and logged workouts. */
final class UserGym {

    private final TrainingChoice training;
    private final TrainingSchedule schedule;
    private final List<Workout> workouts;
    private final ExerciseHistory history;
    private final DeloadCalendar calendar;
    private final WeekPlanner planner;

    UserGym(Answers answers, TrainingSchedule schedule, List<Workout> workouts, ExerciseCatalogue catalogue) {
        this.training = answers.training().orElseThrow();
        this.schedule = schedule;
        this.workouts = List.copyOf(workouts);
        this.history = new ExerciseHistory(workouts);
        this.calendar = new DeloadCalendar(training.experience(), answers.planStart().orElseThrow(), history);
        this.planner = new WeekPlanner(catalogue);
    }

    TrainingChoice training() {
        return training;
    }

    TrainingSchedule schedule() {
        return schedule;
    }

    ExerciseHistory history() {
        return history;
    }

    DeloadCalendar calendar() {
        return calendar;
    }

    WeekPlanner planner() {
        return planner;
    }

    /** GYM-06c: moved days apply while their number matches the training days; otherwise the defaults. */
    List<DayOfWeek> trainingDays() {
        List<DayOfWeek> moved = schedule.movedDays();
        return moved.size() == training.daysPerWeek() ? moved : WeeklySplit.defaultDays(training.daysPerWeek());
    }

    /** GYM-07g: no planned sessions while the user does not follow the app's plan. */
    WeekPlan weekPlan(LocalDate anyDay) {
        if (!schedule.followPlan()) {
            return new WeekPlan(Map.of(), Set.of());
        }
        return planner.plan(training, trainingDays(), calendar.weekNumber(anyDay));
    }

    List<Workout> workoutsOn(LocalDate date) {
        return workouts.stream().filter(workout -> workout.date().equals(date)).toList();
    }
}
