package com.pftapp.application.progress;

import com.pftapp.application.account.InputProblem;
import com.pftapp.application.account.InvalidInputException;
import com.pftapp.application.account.UserId;
import com.pftapp.application.gym.DayStatus;
import com.pftapp.application.gym.ExerciseItem;
import com.pftapp.application.gym.GetWorkouts;
import com.pftapp.application.gym.OwnExercises;
import com.pftapp.application.gym.ShowPlan;
import com.pftapp.application.gym.WeekView;
import com.pftapp.domain.Rounding;
import com.pftapp.domain.gym.Workout;
import com.pftapp.domain.progress.LogHistory;
import com.pftapp.domain.progress.TopSet;
import com.pftapp.domain.progress.TopSets;
import com.pftapp.domain.progress.WeekLog;
import com.pftapp.domain.progress.Weeks;

import java.time.LocalDate;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.OptionalDouble;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/** The summary of one finished week (PROG-03). */
public class ShowWeek {

    /** PROG-03c: planned lifting sessions; cardio days cannot be logged yet. */
    private static final Set<DayStatus> LIFTING_DAYS = EnumSet.of(DayStatus.PLANNED, DayStatus.DONE, DayStatus.MISSED);

    private final ProgressData data;
    private final ShowPlan showPlan;
    private final GetWorkouts getWorkouts;
    private final OwnExercises exercises;
    private final FoodLog foodLog;
    private final TopSets topSets = new TopSets();

    public ShowWeek(ProgressData data, ShowPlan showPlan, GetWorkouts getWorkouts, OwnExercises exercises, FoodLog foodLog) {
        this.data = data;
        this.showPlan = showPlan;
        this.getWorkouts = getWorkouts;
        this.exercises = exercises;
        this.foodLog = foodLog;
    }

    public WeekSummaryView summary(UserId userId, LocalDate monday) {
        UserProgress progress = data.load(userId);
        LogHistory history = progress.history();
        requireFinishedWeek(history, monday);
        WeekLog week = history.week(monday);
        WeekLog weekBefore = history.week(monday.minusWeeks(1));

        WeekView plan = showPlan.week(userId, monday);
        List<Workout> workouts = getWorkouts.between(userId, monday, monday.plusDays(6));
        List<Workout> earlier = getWorkouts.between(userId, LocalDate.MIN, monday.minusDays(1));

        return new WeekSummaryView(
                monday,
                week.weights().weighIns() > 0 ? OptionalDouble.of(Rounding.toTenths(week.weights().average())) : OptionalDouble.empty(),
                week.weights().weighIns(),
                weightChange(week, weekBefore),
                plan.followPlan(),
                (int) plan.days().stream().filter(day -> day.status() == DayStatus.DONE).count(),
                (int) plan.days().stream().filter(day -> LIFTING_DAYS.contains(day.status())).count(),
                (int) workouts.stream().filter(Workout::isOwn).count(),
                named(userId, topSets.of(workouts, earlier)),
                week.stepsAverage(),
                week.stepDays(),
                week.latestWaistCm(),
                difference(week.latestWaistCm(), weekBefore.latestWaistCm()),
                foodLog.daysLogged(userId, monday, monday.plusDays(6)),
                foodLog.daysOnTarget(userId, monday, monday.plusDays(6)),
                week.sleep());
    }

    /** PROG-03a: a Monday from the first week with an entry up to the last finished week. */
    private void requireFinishedWeek(LogHistory history, LocalDate monday) {
        boolean finished = Weeks.isMonday(monday)
                && history.firstWeek().filter(first -> !monday.isBefore(first)).isPresent()
                && !monday.isAfter(Weeks.lastFinished(data.today()));
        if (!finished) {
            throw new InvalidInputException(List.of(InputProblem.format("weekStart")));
        }
    }

    /** PROG-03b. */
    private static OptionalDouble weightChange(WeekLog week, WeekLog weekBefore) {
        if (week.weights().weighIns() == 0 || weekBefore.weights().weighIns() == 0) {
            return OptionalDouble.empty();
        }
        return OptionalDouble.of(Rounding.toTenths(week.weights().average() - weekBefore.weights().average()));
    }

    private static OptionalDouble difference(OptionalDouble latest, OptionalDouble before) {
        return latest.isPresent() && before.isPresent()
                ? OptionalDouble.of(Rounding.toTenths(latest.getAsDouble() - before.getAsDouble()))
                : OptionalDouble.empty();
    }

    private List<TopSetView> named(UserId userId, List<TopSet> sets) {
        Map<String, ExerciseItem> byId = exercises.list(userId).stream()
                .collect(Collectors.toMap(ExerciseItem::id, Function.identity()));
        return sets.stream().map(set -> {
            ExerciseItem item = byId.get(set.exerciseId());
            return item == null
                    ? new TopSetView(set, set.exerciseId(), set.exerciseId(), set.loadKg().isEmpty())
                    : new TopSetView(set, item.nameEn(), item.nameSr(), item.bodyweight());
        }).toList();
    }
}
