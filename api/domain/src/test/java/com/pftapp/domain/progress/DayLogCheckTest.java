package com.pftapp.domain.progress;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;
import java.util.OptionalDouble;
import java.util.OptionalInt;

import static org.assertj.core.api.Assertions.assertThat;

class DayLogCheckTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 1);

    private final DayLogCheck check = new DayLogCheck();

    private static DayLog weight(LocalDate date, double kg) {
        return new DayLog(date, OptionalDouble.of(kg), OptionalDouble.empty(), OptionalInt.empty(), Sleep.NOT_LOGGED);
    }

    @Test
    @DisplayName("PROG-01a: a weight from 35 to 300 kg today is allowed, both ends included")
    void weightInRange() {
        assertThat(check.problems(weight(TODAY, 35), TODAY)).isEmpty();
        assertThat(check.problems(weight(TODAY, 300), TODAY)).isEmpty();
    }

    @Test
    @DisplayName("PROG-01d: a weight outside 35 to 300 kg gives OUT_OF_RANGE on weightKg with the range")
    void weightOutOfRange() {
        List<LogProblem> problems = check.problems(weight(TODAY, 34.9), TODAY);

        assertThat(problems).containsExactly(LogProblem.outOfRange(LogField.WEIGHT));
        assertThat(LogField.WEIGHT.min()).isEqualTo(35);
        assertThat(LogField.WEIGHT.max()).isEqualTo(300);
        assertThat(check.problems(weight(TODAY, 300.1), TODAY)).containsExactly(LogProblem.outOfRange(LogField.WEIGHT));
    }

    @Test
    @DisplayName("PROG-01b: a date from today back to 30 days before is allowed; older or future gives DATE_OUT_OF_RANGE")
    void dateWindow() {
        assertThat(check.problems(weight(TODAY.minusDays(30), 90), TODAY)).isEmpty();
        assertThat(check.problems(weight(TODAY.minusDays(31), 90), TODAY)).containsExactly(LogProblem.dateOutOfRange());
        assertThat(check.problems(weight(TODAY.plusDays(1), 90), TODAY)).containsExactly(LogProblem.dateOutOfRange());
        assertThat(check.isDateAllowed(TODAY.minusDays(30), TODAY)).isTrue();
        assertThat(check.isDateAllowed(TODAY.minusDays(31), TODAY)).isFalse();
    }

    @Test
    @DisplayName("PROG-05a: a waist from 40 to 200 cm is allowed, outside gives OUT_OF_RANGE on waistCm")
    void waistRange() {
        DayLog ok = new DayLog(TODAY, OptionalDouble.empty(), OptionalDouble.of(40), OptionalInt.empty(), Sleep.NOT_LOGGED);
        DayLog tooBig = new DayLog(TODAY, OptionalDouble.empty(), OptionalDouble.of(200.1), OptionalInt.empty(), Sleep.NOT_LOGGED);

        assertThat(check.problems(ok, TODAY)).isEmpty();
        assertThat(check.problems(tooBig, TODAY)).containsExactly(LogProblem.outOfRange(LogField.WAIST));
    }

    @Test
    @DisplayName("LOG-2: steps from 0 to 100,000 are allowed, outside gives OUT_OF_RANGE on steps")
    void stepsRange() {
        DayLog none = new DayLog(TODAY, OptionalDouble.empty(), OptionalDouble.empty(), OptionalInt.of(0), Sleep.NOT_LOGGED);
        DayLog tooMany = new DayLog(TODAY, OptionalDouble.empty(), OptionalDouble.empty(), OptionalInt.of(100_001), Sleep.NOT_LOGGED);

        assertThat(check.problems(none, TODAY)).isEmpty();
        assertThat(check.problems(tooMany, TODAY)).containsExactly(LogProblem.outOfRange(LogField.STEPS));
    }

    @Test
    @DisplayName("LOG-1: a day with no value gives NOTHING_TO_SAVE")
    void nothingToSave() {
        DayLog empty = new DayLog(TODAY, OptionalDouble.empty(), OptionalDouble.empty(), OptionalInt.empty(), Sleep.NOT_LOGGED);

        assertThat(check.problems(empty, TODAY)).containsExactly(LogProblem.nothingToSave());
    }

    @Test
    @DisplayName("LOG-1: every problem is reported at once")
    void allProblems() {
        DayLog bad = new DayLog(TODAY.minusDays(40), OptionalDouble.of(20), OptionalDouble.of(10), OptionalInt.of(-1), Sleep.NOT_LOGGED);

        assertThat(check.problems(bad, TODAY)).containsExactly(
                LogProblem.dateOutOfRange(),
                LogProblem.outOfRange(LogField.WEIGHT),
                LogProblem.outOfRange(LogField.WAIST),
                LogProblem.outOfRange(LogField.STEPS));
    }

    @Test
    @DisplayName("PROG-01a, PROG-05a: weight and waist are kept to 0.1")
    void roundedToTenths() {
        DayLog log = new DayLog(TODAY, OptionalDouble.of(94.86), OptionalDouble.of(99.04), OptionalInt.of(8000), Sleep.NOT_LOGGED);

        DayLog rounded = log.rounded();

        assertThat(rounded.weightKg()).hasValue(94.9);
        assertThat(rounded.waistCm()).hasValue(99.0);
        assertThat(rounded.steps()).hasValue(8000);
    }

    private static DayLog sleep(double hours, int quality) {
        return DayLog.emptyOn(TODAY).withSleep(Sleep.of(hours, quality));
    }

    @Test
    @DisplayName("SLP-01a, SLP-01b: only sleep is enough for an entry; 0 to 16 hours and quality 1 to 5 are allowed, both ends included")
    void sleepInRange() {
        assertThat(check.problems(sleep(0, 1), TODAY)).isEmpty();
        assertThat(check.problems(sleep(16, 5), TODAY)).isEmpty();
    }

    @Test
    @DisplayName("SLP-01d: sleep outside the ranges gives OUT_OF_RANGE on each value")
    void sleepOutOfRange() {
        assertThat(check.problems(sleep(16.25, 6), TODAY)).containsExactly(
                LogProblem.outOfRange(LogField.SLEEP_HOURS), LogProblem.outOfRange(LogField.SLEEP_QUALITY));
        assertThat(check.problems(sleep(8, 0), TODAY)).containsExactly(LogProblem.outOfRange(LogField.SLEEP_QUALITY));
    }

    @Test
    @DisplayName("SLP-01c: hours are kept to the nearest quarter")
    void sleepRoundedToQuarters() {
        assertThat(sleep(7.4, 3).rounded().sleep()).isEqualTo(Sleep.of(7.5, 3));
        assertThat(sleep(7.1, 3).rounded().sleep()).isEqualTo(Sleep.of(7, 3));
    }
}
