package com.pftapp.domain.progress;

import com.pftapp.domain.Rounding;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.OptionalDouble;
import java.util.OptionalInt;
import java.util.function.Predicate;

/** All of one user's daily logs, oldest first: the trend (PROG-02), the waist (PROG-05) and each week (PROG-03). */
public class LogHistory {

    private static final int WINDOW_DAYS = 7;
    /** PROG-02f. */
    private static final int WEIGH_INS_FOR_RATE = 2;

    private final List<DayLog> logs;

    public LogHistory(List<DayLog> logs) {
        this.logs = logs.stream().sorted(Comparator.comparing(DayLog::date)).toList();
    }

    /** PROG-02b: the mean of the weights in the 7 days ending on this day. */
    public OptionalDouble averageOn(LocalDate day) {
        return average(weightsBetween(day.minusDays(WINDOW_DAYS - 1), day));
    }

    /** PROG-02a, PROG-02b: the logged days from one date to another, each weight with its 7-day average to 0.1. */
    public List<ChartDay> chartDays(LocalDate from, LocalDate to) {
        return logs.stream()
                .filter(between(from, to))
                .map(log -> new ChartDay(log, log.weightKg().isPresent() ? tenths(averageOn(log.date())) : OptionalDouble.empty()))
                .toList();
    }

    /** PROG-02d: today's 7-day average, or the latest day's with a weight when the last 7 days have none. */
    public OptionalDouble currentAverage(LocalDate today) {
        OptionalDouble todays = averageOn(today);
        if (todays.isPresent()) {
            return tenths(todays);
        }
        return latestWeightLog().map(log -> tenths(averageOn(log.date()))).orElse(OptionalDouble.empty());
    }

    /** PROG-02e: the current average minus the first weight, to 0.1 kg. */
    public OptionalDouble sinceStart(LocalDate today) {
        OptionalDouble current = currentAverage(today);
        OptionalDouble start = startWeight();
        return current.isPresent() && start.isPresent()
                ? OptionalDouble.of(Rounding.toTenths(current.getAsDouble() - start.getAsDouble()))
                : OptionalDouble.empty();
    }

    /** PROG-02f: the last 7 days' average minus the 7 days before, in kg a week to 0.1. */
    public OptionalDouble rateKgPerWeek(LocalDate today) {
        List<Double> recent = weightsBetween(today.minusDays(WINDOW_DAYS - 1), today);
        List<Double> before = weightsBetween(today.minusDays(2 * WINDOW_DAYS - 1), today.minusDays(WINDOW_DAYS));
        if (recent.size() < WEIGH_INS_FOR_RATE || before.size() < WEIGH_INS_FOR_RATE) {
            return OptionalDouble.empty();
        }
        return OptionalDouble.of(Rounding.toTenths(average(recent).getAsDouble() - average(before).getAsDouble()));
    }

    /** PROG-02g: the latest waist minus the first, to 0.1 cm. Needs 2 waist entries. */
    public OptionalDouble waistChange() {
        List<Double> waists = logs.stream().flatMapToDouble(log -> log.waistCm().stream()).boxed().toList();
        if (waists.size() < 2) {
            return OptionalDouble.empty();
        }
        return OptionalDouble.of(Rounding.toTenths(waists.getLast() - waists.getFirst()));
    }

    /** PROG-05b: no waist entry in the last 7 days. */
    public boolean waistDue(LocalDate today) {
        return logs.stream().filter(between(today.minusDays(WINDOW_DAYS - 1), today)).noneMatch(log -> log.waistCm().isPresent());
    }

    /** PROG-03a: the Monday of the first entry. */
    public Optional<LocalDate> firstWeek() {
        return logs.stream().findFirst().map(log -> Weeks.mondayOf(log.date()));
    }

    /** LOG-3: the first weight is the start weight. */
    public OptionalDouble startWeight() {
        return logs.stream().flatMapToDouble(log -> log.weightKg().stream()).findFirst();
    }

    /** UI-2: the latest weight, to fill the log form. */
    public OptionalDouble latestWeight() {
        return latestWeightLog().map(DayLog::weightKg).orElse(OptionalDouble.empty());
    }

    public long weightCount() {
        return logs.stream().filter(log -> log.weightKg().isPresent()).count();
    }

    public Optional<DayLog> on(LocalDate date) {
        return logs.stream().filter(log -> log.date().equals(date)).findFirst();
    }

    /** PROG-03b, PROG-03f, CHK-1, CHK-4, SLP-02c: the week that starts on this Monday. */
    public WeekLog week(LocalDate monday) {
        List<DayLog> days = logs.stream().filter(between(monday, monday.plusDays(WINDOW_DAYS - 1))).toList();
        List<Integer> steps = days.stream().flatMapToInt(log -> log.steps().stream()).boxed().toList();
        OptionalDouble latestWaist = days.stream().flatMapToDouble(log -> log.waistCm().stream()).reduce((first, second) -> second);
        OptionalInt stepsAverage = steps.isEmpty()
                ? OptionalInt.empty()
                : OptionalInt.of(Math.toIntExact(Math.round(steps.stream().mapToInt(Integer::intValue).average().orElseThrow())));
        List<Double> weights = days.stream().flatMapToDouble(log -> log.weightKg().stream()).boxed().toList();
        return new WeekLog(WeekWeights.of(weights), latestWaist, stepsAverage, steps.size(), WeekSleep.of(days));
    }

    private Optional<DayLog> latestWeightLog() {
        return logs.reversed().stream().filter(log -> log.weightKg().isPresent()).findFirst();
    }

    private List<Double> weightsBetween(LocalDate from, LocalDate to) {
        return logs.stream().filter(between(from, to)).flatMapToDouble(log -> log.weightKg().stream()).boxed().toList();
    }

    private static Predicate<DayLog> between(LocalDate from, LocalDate to) {
        return log -> !log.date().isBefore(from) && !log.date().isAfter(to);
    }

    private static OptionalDouble average(List<Double> values) {
        return values.stream().mapToDouble(Double::doubleValue).average();
    }

    private static OptionalDouble tenths(OptionalDouble value) {
        return value.isPresent() ? OptionalDouble.of(Rounding.toTenths(value.getAsDouble())) : value;
    }
}
