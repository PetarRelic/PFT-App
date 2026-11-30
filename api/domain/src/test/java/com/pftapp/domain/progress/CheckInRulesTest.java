package com.pftapp.domain.progress;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.OptionalDouble;

import static org.assertj.core.api.Assertions.assertThat;

class CheckInRulesTest {

    private static final int MALE_FLOOR = 1500;
    private static final int FEMALE_FLOOR = 1200;
    private static final int ALL_DAYS = 7;

    private final CheckInRules rules = new CheckInRules();

    /** Three full weeks of weigh-ins with these averages, no waist, food logged every day, goal far below. */
    private static CheckInInput.Builder weeks(double twoWeeksAgo, double lastWeek, double thisWeek) {
        return CheckInInput.builder()
                .weeks(new WeekWeights(twoWeeksAgo, 7), new WeekWeights(lastWeek, 7), new WeekWeights(thisWeek, 7))
                .currentAverageKg(thisWeek)
                .foodLoggedDays(ALL_DAYS)
                .goalWeightKg(50);
    }

    @Test
    @DisplayName("ADJ-a: 95.0, 94.9, 94.8 at 2210 kcal is too slow twice: 2110 kcal")
    void adjA() {
        CheckIn checkIn = rules.evaluate(weeks(95.0, 94.9, 94.8).targetKcal(2210).floorKcal(MALE_FLOOR).build());

        assertThat(checkIn.result()).isEqualTo(CheckInResult.TOO_SLOW);
        assertThat(checkIn.ratesPercent()).containsExactly(0.11, 0.11);
        assertThat(checkIn.kcalChange()).isEqualTo(-100);
        assertThat(checkIn.stepChange()).isZero();
        assertThat(checkIn.suggestsChange()).isTrue();
    }

    @Test
    @DisplayName("ADJ-b: 90.0, 89.0, 88.0 at 2500 kcal is too fast twice: 2600 kcal")
    void adjB() {
        CheckIn checkIn = rules.evaluate(weeks(90.0, 89.0, 88.0).targetKcal(2500).floorKcal(MALE_FLOOR).build());

        assertThat(checkIn.result()).isEqualTo(CheckInResult.TOO_FAST);
        assertThat(checkIn.ratesPercent()).containsExactly(1.11, 1.12);
        assertThat(checkIn.kcalChange()).isEqualTo(100);
    }

    @Test
    @DisplayName("ADJ-c: 80.0, 79.6, 79.2 at 1700 kcal is on track: no change")
    void adjC() {
        CheckIn checkIn = rules.evaluate(weeks(80.0, 79.6, 79.2).targetKcal(1700).floorKcal(FEMALE_FLOOR).build());

        assertThat(checkIn.result()).isEqualTo(CheckInResult.ON_TRACK);
        assertThat(checkIn.ratesPercent()).containsExactly(0.5, 0.5);
        assertThat(checkIn.suggestsChange()).isFalse();
    }

    @Test
    @DisplayName("ADJ-d: 60.0, 59.95, 59.9 at the 1200 kcal floor: calories stay, steps 8,000 to 9,500, FLOOR_REACHED")
    void adjD() {
        CheckIn checkIn = rules.evaluate(weeks(60.0, 59.95, 59.9).targetKcal(1200).floorKcal(FEMALE_FLOOR).build());

        assertThat(checkIn.result()).isEqualTo(CheckInResult.FLOOR_REACHED);
        assertThat(checkIn.kcalChange()).isZero();
        assertThat(checkIn.stepChange()).isEqualTo(1500);
        assertThat(StepTarget.withBonus(checkIn.stepChange())).isEqualTo(9500);
        assertThat(checkIn.suggestsChange()).isTrue();
    }

    @Test
    @DisplayName("ADJ-d: a cut that would end below the floor is FLOOR_REACHED, one that ends on it is a cut")
    void floorBoundary() {
        CheckIn above = rules.evaluate(weeks(95.0, 94.9, 94.8).targetKcal(1600).floorKcal(MALE_FLOOR).build());
        CheckIn below = rules.evaluate(weeks(95.0, 94.9, 94.8).targetKcal(1590).floorKcal(MALE_FLOOR).build());

        assertThat(above.result()).isEqualTo(CheckInResult.TOO_SLOW);
        assertThat(below.result()).isEqualTo(CheckInResult.FLOOR_REACHED);
    }

    @Test
    @DisplayName("ADJ-e, CHK-2: this week has 3 weigh-ins: INSUFFICIENT_DATA, 1 more needed")
    void adjE() {
        CheckInInput input = weeks(95.0, 94.9, 94.8).targetKcal(2210).floorKcal(MALE_FLOOR)
                .weeks(new WeekWeights(95.0, 5), new WeekWeights(94.9, 4), new WeekWeights(94.8, 3))
                .build();

        CheckIn checkIn = rules.evaluate(input);

        assertThat(checkIn.result()).isEqualTo(CheckInResult.INSUFFICIENT_DATA);
        assertThat(checkIn.weighInsNeeded()).isEqualTo(1);
        assertThat(checkIn.ratesPercent()).isEmpty();
        assertThat(checkIn.suggestsChange()).isFalse();
    }

    @Test
    @DisplayName("CHK-2: a week with no weigh-ins needs 4")
    void emptyWeek() {
        CheckInInput input = weeks(95.0, 94.9, 94.8).targetKcal(2210).floorKcal(MALE_FLOOR)
                .weeks(WeekWeights.none(), new WeekWeights(94.9, 7), new WeekWeights(94.8, 7))
                .build();

        assertThat(rules.evaluate(input).weighInsNeeded()).isEqualTo(4);
    }

    @Test
    @DisplayName("ADJ-f: one slow week after a normal one is no change: both rates must point the same way")
    void adjF() {
        CheckIn checkIn = rules.evaluate(weeks(95.5, 95.0, 94.8).targetKcal(2210).floorKcal(MALE_FLOOR).build());

        assertThat(checkIn.result()).isEqualTo(CheckInResult.ON_TRACK);
        assertThat(checkIn.ratesPercent()).containsExactly(0.52, 0.21);
        assertThat(checkIn.suggestsChange()).isFalse();
    }

    @Test
    @DisplayName("ADJ-h: flat scale and waist 100.0 to 98.8 cm: no change, RECOMPOSITION")
    void adjH() {
        CheckIn checkIn = rules.evaluate(weeks(95.0, 94.9, 94.8).targetKcal(2210).floorKcal(MALE_FLOOR)
                .waist(OptionalDouble.of(100.0), OptionalDouble.of(98.8)).foodLoggedDays(6).build());

        assertThat(checkIn.result()).isEqualTo(CheckInResult.RECOMPOSITION);
        assertThat(checkIn.suggestsChange()).isFalse();
    }

    @Test
    @DisplayName("ADJ-i: flat scale and waist 100.0 to 99.8 cm with food logged 6 of 7 days: 2210 to 2110 kcal")
    void adjI() {
        CheckIn checkIn = rules.evaluate(weeks(95.0, 94.9, 94.8).targetKcal(2210).floorKcal(MALE_FLOOR)
                .waist(OptionalDouble.of(100.0), OptionalDouble.of(99.8)).foodLoggedDays(6).build());

        assertThat(checkIn.result()).isEqualTo(CheckInResult.TOO_SLOW);
        assertThat(checkIn.kcalChange()).isEqualTo(-100);
    }

    @Test
    @DisplayName("ADJ-j: flat scale, no waist, food logged 3 of 7 days: no change, LOG_FOOD_FIRST")
    void adjJ() {
        CheckIn checkIn = rules.evaluate(weeks(95.0, 94.9, 94.8).targetKcal(2210).floorKcal(MALE_FLOOR)
                .foodLoggedDays(3).build());

        assertThat(checkIn.result()).isEqualTo(CheckInResult.LOG_FOOD_FIRST);
        assertThat(checkIn.suggestsChange()).isFalse();
    }

    @Test
    @DisplayName("ADJ-9: food logged on exactly 5 of 7 days is enough for a cut")
    void fiveFoodDaysAreEnough() {
        CheckIn checkIn = rules.evaluate(weeks(95.0, 94.9, 94.8).targetKcal(2210).floorKcal(MALE_FLOOR)
                .foodLoggedDays(5).build());

        assertThat(checkIn.result()).isEqualTo(CheckInResult.TOO_SLOW);
    }

    @Test
    @DisplayName("ADJ-k: 95.0, 94.6, 94.2 (0.42%, 0.42%): no change, SLOW_BUT_OK")
    void adjK() {
        CheckIn checkIn = rules.evaluate(weeks(95.0, 94.6, 94.2).targetKcal(2210).floorKcal(MALE_FLOOR).build());

        assertThat(checkIn.result()).isEqualTo(CheckInResult.SLOW_BUT_OK);
        assertThat(checkIn.ratesPercent()).containsExactly(0.42, 0.42);
        assertThat(checkIn.suggestsChange()).isFalse();
    }

    @Test
    @DisplayName("ADJ-3: a gaining scale counts as too slow")
    void gainingIsTooSlow() {
        CheckIn checkIn = rules.evaluate(weeks(95.0, 95.3, 95.6).targetKcal(2210).floorKcal(MALE_FLOOR).build());

        assertThat(checkIn.result()).isEqualTo(CheckInResult.TOO_SLOW);
        assertThat(checkIn.ratesPercent()).containsExactly(-0.32, -0.31);
    }

    @Test
    @DisplayName("CHK-3: a too-fast loss is checked before the food rule")
    void tooFastNeedsNoFoodLog() {
        CheckIn checkIn = rules.evaluate(weeks(90.0, 89.0, 88.0).targetKcal(2500).floorKcal(MALE_FLOOR)
                .foodLoggedDays(0).build());

        assertThat(checkIn.result()).isEqualTo(CheckInResult.TOO_FAST);
    }

    @Test
    @DisplayName("CHK-5: while waiting two weeks after an accepted change, the result shows but suggests nothing")
    void waitingAfterAChange() {
        CheckIn checkIn = rules.evaluate(weeks(95.0, 94.9, 94.8).targetKcal(2210).floorKcal(MALE_FLOOR)
                .waiting(true).build());

        assertThat(checkIn.result()).isEqualTo(CheckInResult.TOO_SLOW);
        assertThat(checkIn.kcalChange()).isZero();
        assertThat(checkIn.suggestsChange()).isFalse();
    }

    @Test
    @DisplayName("CHK-6: at or below the goal weight the result is GOAL_REACHED with no suggestion")
    void goalReached() {
        CheckIn checkIn = rules.evaluate(weeks(86.0, 85.5, 85.0).targetKcal(2210).floorKcal(MALE_FLOOR)
                .goalWeightKg(85).build());

        assertThat(checkIn.result()).isEqualTo(CheckInResult.GOAL_REACHED);
        assertThat(checkIn.suggestsChange()).isFalse();
        assertThat(checkIn.ratesPercent()).isEqualTo(List.of(0.58, 0.58));
    }
}
