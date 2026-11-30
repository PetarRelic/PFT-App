package com.pftapp.domain.progress;

import com.pftapp.domain.Rounding;

import java.util.List;
import java.util.function.DoublePredicate;

/** The weekly check-in: rules ADJ-1 to ADJ-5 and ADJ-9 to ADJ-11, in the order of CHK-3. */
public class CheckInRules {

    static final int KCAL_STEP = 100;
    /** ADJ-4. */
    static final int STEP_INCREASE = 1500;
    private static final double TOO_FAST_PERCENT = 1.0;
    private static final double TOO_SLOW_PERCENT = 0.25;
    private static final double ON_TRACK_PERCENT = 0.5;
    /** ADJ-10. */
    private static final double RECOMPOSITION_WAIST_CM = 1.0;
    /** ADJ-9. */
    private static final int FOOD_DAYS_NEEDED = 5;

    public CheckIn evaluate(CheckInInput input) {
        List<WeekWeights> weeks = List.of(input.twoWeeksAgo(), input.lastWeek(), input.thisWeek());
        if (!weeks.stream().allMatch(WeekWeights::isEnough)) {
            int missing = weeks.stream().mapToInt(WeekWeights::missingWeighIns).max().orElseThrow();
            return new CheckIn(CheckInResult.INSUFFICIENT_DATA, List.of(), missing, 0, 0);
        }
        List<Double> rates = List.of(rate(input.twoWeeksAgo(), input.lastWeek()), rate(input.lastWeek(), input.thisWeek()));
        if (input.currentAverageKg() <= input.goalWeightKg()) {
            return noChange(CheckInResult.GOAL_REACHED, rates);
        }
        CheckIn checkIn = byRates(input, rates);
        return input.waiting() ? noChange(checkIn.result(), rates) : checkIn;
    }

    private static CheckIn byRates(CheckInInput input, List<Double> rates) {
        if (all(rates, rate -> rate > TOO_FAST_PERCENT)) {
            return new CheckIn(CheckInResult.TOO_FAST, rates, 0, KCAL_STEP, 0);
        }
        if (all(rates, rate -> rate < TOO_SLOW_PERCENT)) {
            return tooSlow(input, rates);
        }
        if (all(rates, rate -> rate < ON_TRACK_PERCENT)) {
            return noChange(CheckInResult.SLOW_BUT_OK, rates);
        }
        return noChange(CheckInResult.ON_TRACK, rates);
    }

    private static CheckIn tooSlow(CheckInInput input, List<Double> rates) {
        if (waistShrank(input)) {
            return noChange(CheckInResult.RECOMPOSITION, rates);
        }
        if (input.foodLoggedDays() < FOOD_DAYS_NEEDED) {
            return noChange(CheckInResult.LOG_FOOD_FIRST, rates);
        }
        if (input.targetKcal() - KCAL_STEP < input.floorKcal()) {
            return new CheckIn(CheckInResult.FLOOR_REACHED, rates, 0, 0, STEP_INCREASE);
        }
        return new CheckIn(CheckInResult.TOO_SLOW, rates, 0, -KCAL_STEP, 0);
    }

    /** CHK-4: the latest waist of week W-2 against the latest of week W. */
    private static boolean waistShrank(CheckInInput input) {
        return input.waistTwoWeeksAgo().isPresent() && input.waistThisWeek().isPresent()
                && Rounding.toTenths(input.waistTwoWeeksAgo().getAsDouble() - input.waistThisWeek().getAsDouble()) >= RECOMPOSITION_WAIST_CM;
    }

    /** ADJ-2, to 2 decimals, positive when losing. */
    private static double rate(WeekWeights previous, WeekWeights current) {
        return Rounding.toHundredths((previous.average() - current.average()) / previous.average() * 100);
    }

    private static boolean all(List<Double> rates, DoublePredicate test) {
        return rates.stream().mapToDouble(Double::doubleValue).allMatch(test);
    }

    private static CheckIn noChange(CheckInResult result, List<Double> rates) {
        return new CheckIn(result, rates, 0, 0, 0);
    }
}
