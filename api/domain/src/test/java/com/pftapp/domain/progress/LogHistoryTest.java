package com.pftapp.domain.progress;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.OptionalDouble;
import java.util.OptionalInt;

import static org.assertj.core.api.Assertions.assertThat;

class LogHistoryTest {

    /** A Tuesday. */
    private static final LocalDate TODAY = LocalDate.of(2026, 12, 1);

    static DayLog weight(LocalDate date, double kg) {
        return new DayLog(date, OptionalDouble.of(kg), OptionalDouble.empty(), OptionalInt.empty(), Sleep.NOT_LOGGED);
    }

    static DayLog waist(LocalDate date, double cm) {
        return new DayLog(date, OptionalDouble.empty(), OptionalDouble.of(cm), OptionalInt.empty(), Sleep.NOT_LOGGED);
    }

    static DayLog steps(LocalDate date, int count) {
        return new DayLog(date, OptionalDouble.empty(), OptionalDouble.empty(), OptionalInt.of(count), Sleep.NOT_LOGGED);
    }

    /** One weight a day from the first date, in order. */
    static List<DayLog> daily(LocalDate first, double... kgs) {
        List<DayLog> logs = new ArrayList<>();
        for (int i = 0; i < kgs.length; i++) {
            logs.add(weight(first.plusDays(i), kgs[i]));
        }
        return logs;
    }

    @Test
    @DisplayName("PROG-02b: the 7-day average is the mean of the weights in the 7 days ending that day, skipping empty days")
    void movingAverage() {
        LogHistory history = new LogHistory(List.of(
                weight(TODAY.minusDays(7), 200),
                weight(TODAY.minusDays(6), 100),
                weight(TODAY.minusDays(3), 99),
                weight(TODAY, 98)));

        assertThat(history.averageOn(TODAY)).hasValue(99.0);
        assertThat(history.averageOn(TODAY.minusDays(6))).hasValue(150.0);
        assertThat(history.averageOn(TODAY.minusDays(20))).isEmpty();
    }

    @Test
    @DisplayName("PROG-02b: chart days are oldest first with the 7-day average to 0.1 on days with a weight")
    void chartDays() {
        LogHistory history = new LogHistory(List.of(
                weight(TODAY, 98.0),
                weight(TODAY.minusDays(1), 98.5),
                steps(TODAY.minusDays(2), 9000)));

        List<ChartDay> days = history.chartDays(TODAY.minusDays(1), TODAY);

        assertThat(days).extracting(day -> day.log().date()).containsExactly(TODAY.minusDays(1), TODAY);
        assertThat(days.get(1).averageKg()).hasValue(98.3);
        assertThat(history.chartDays(TODAY.minusDays(2), TODAY).getFirst().averageKg()).isEmpty();
    }

    @Test
    @DisplayName("PROG-02d: the current average is today's, or the latest day's with a weight when the last 7 days have none")
    void currentAverage() {
        LogHistory recent = new LogHistory(daily(TODAY.minusDays(2), 99, 98, 97));
        LogHistory old = new LogHistory(daily(TODAY.minusDays(12), 99, 97));

        assertThat(recent.currentAverage(TODAY)).hasValue(98.0);
        assertThat(old.currentAverage(TODAY)).hasValue(98.0);
        assertThat(new LogHistory(List.of()).currentAverage(TODAY)).isEmpty();
    }

    @Test
    @DisplayName("PROG-02e: since start is the current average minus the first weight, to 0.1 kg")
    void sinceStart() {
        LogHistory history = new LogHistory(daily(TODAY.minusDays(20), 100, 99.6, 99.9, 99.5, 99.7, 99.2, 99.4, 99.3, 99.0,
                99.4, 98.9, 99.1, 98.8, 98.6, 99.0, 98.7, 98.5, 98.8, 98.3, 98.6, 98.4));

        assertThat(history.sinceStart(TODAY)).hasValue(-1.4);
    }

    @Test
    @DisplayName("PROG-02f: the rate is the last 7 days' average minus the 7 days before, in kg a week")
    void rate() {
        List<DayLog> logs = new ArrayList<>(daily(TODAY.minusDays(13), 100, 100, 100, 100, 100, 100, 100));
        logs.addAll(daily(TODAY.minusDays(6), 99.5, 99.5, 99.5, 99.5, 99.5, 99.5, 99.5));

        assertThat(new LogHistory(logs).rateKgPerWeek(TODAY)).hasValue(-0.5);
    }

    @Test
    @DisplayName("PROG-02f: the rate needs at least 2 weigh-ins in each 7-day window")
    void rateNeedsTwoWeighInsInEachWindow() {
        List<DayLog> logs = List.of(weight(TODAY.minusDays(10), 100), weight(TODAY.minusDays(3), 99), weight(TODAY, 99));

        assertThat(new LogHistory(logs).rateKgPerWeek(TODAY)).isEmpty();
    }

    @Test
    @DisplayName("PROG-02g: the waist change is the latest waist minus the first, to 0.1 cm")
    void waistChange() {
        LogHistory history = new LogHistory(List.of(waist(TODAY.minusDays(14), 100.0), waist(TODAY.minusDays(7), 99.2),
                waist(TODAY, 98.5)));

        assertThat(history.waistChange()).hasValue(-1.5);
        assertThat(new LogHistory(List.of(waist(TODAY, 98))).waistChange()).isEmpty();
    }

    @Test
    @DisplayName("PROG-05b: a waist is due when none was logged in the last 7 days")
    void waistDue() {
        assertThat(new LogHistory(List.of(waist(TODAY.minusDays(6), 99))).waistDue(TODAY)).isFalse();
        assertThat(new LogHistory(List.of(waist(TODAY.minusDays(7), 99))).waistDue(TODAY)).isTrue();
        assertThat(new LogHistory(List.of()).waistDue(TODAY)).isTrue();
    }

    @Test
    @DisplayName("PROG-03a: the first week is the Monday of the first entry")
    void firstWeek() {
        LogHistory history = new LogHistory(List.of(steps(TODAY, 100), weight(LocalDate.of(2026, 11, 19), 95)));

        assertThat(history.firstWeek()).contains(LocalDate.of(2026, 11, 16));
        assertThat(new LogHistory(List.of()).firstWeek()).isEmpty();
    }

    @Test
    @DisplayName("PROG-03b, PROG-03f, CHK-4: a week has its weight average and weigh-ins, latest waist and step average")
    void week() {
        LocalDate monday = LocalDate.of(2026, 11, 23);
        LogHistory history = new LogHistory(List.of(
                new DayLog(monday, OptionalDouble.of(95), OptionalDouble.of(100), OptionalInt.of(8000), Sleep.NOT_LOGGED),
                new DayLog(monday.plusDays(2), OptionalDouble.of(94), OptionalDouble.of(99.5), OptionalInt.of(7901), Sleep.NOT_LOGGED),
                weight(monday.plusDays(7), 50)));

        WeekLog week = history.week(monday);

        assertThat(week.weights()).isEqualTo(new WeekWeights(94.5, 2));
        assertThat(week.latestWaistCm()).hasValue(99.5);
        assertThat(week.stepsAverage()).hasValue(7951);
        assertThat(week.stepDays()).isEqualTo(2);
        assertThat(history.week(monday.minusWeeks(1)).weights().weighIns()).isZero();
        assertThat(history.week(monday.minusWeeks(1)).stepsAverage()).isEmpty();
    }

    @Test
    @DisplayName("LOG-3: the first weight is the start weight")
    void startWeight() {
        LogHistory history = new LogHistory(List.of(weight(TODAY, 90), weight(TODAY.minusDays(3), 95), steps(TODAY.minusDays(9), 1)));

        assertThat(history.startWeight()).hasValue(95.0);
        assertThat(history.latestWeight()).hasValue(90.0);
        assertThat(history.weightCount()).isEqualTo(2);
    }

    private static DayLog sleep(LocalDate date, OptionalDouble hours, OptionalInt quality) {
        return DayLog.emptyOn(date).withSleep(new Sleep(hours, quality));
    }

    @Test
    @DisplayName("SLP-02c: a week's sleep averages each value over the days that have it; nights have hours or quality")
    void weekSleep() {
        LocalDate monday = LocalDate.of(2026, 11, 23);
        LogHistory history = new LogHistory(List.of(
                sleep(monday, OptionalDouble.of(7.5), OptionalInt.of(4)),
                sleep(monday.plusDays(1), OptionalDouble.of(6.25), OptionalInt.empty()),
                sleep(monday.plusDays(2), OptionalDouble.empty(), OptionalInt.of(3)),
                weight(monday.plusDays(3), 95),
                sleep(monday.plusDays(7), OptionalDouble.of(16), OptionalInt.of(1))));

        assertThat(history.week(monday).sleep()).isEqualTo(new WeekSleep(OptionalDouble.of(6.9), OptionalDouble.of(3.5), 3));
        assertThat(history.week(monday.minusWeeks(1)).sleep())
                .isEqualTo(new WeekSleep(OptionalDouble.empty(), OptionalDouble.empty(), 0));
    }
}
