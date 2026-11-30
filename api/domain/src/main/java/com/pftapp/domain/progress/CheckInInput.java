package com.pftapp.domain.progress;

import java.util.OptionalDouble;

/**
 * What a check-in looks at (CHK-1 to CHK-6): the weights of weeks W-2, W-1 and W, the latest waist in weeks W-2 and W,
 * the days with food logged in week W, the current calorie target and floor, whether a recent change is still being
 * given its two weeks (CHK-5), and the current average and goal (CHK-6).
 */
public record CheckInInput(WeekWeights twoWeeksAgo, WeekWeights lastWeek, WeekWeights thisWeek,
                           OptionalDouble waistTwoWeeksAgo, OptionalDouble waistThisWeek, int foodLoggedDays,
                           int targetKcal, int floorKcal, boolean waiting, double currentAverageKg, double goalWeightKg) {

    public static Builder builder() {
        return new Builder();
    }

    /** Builds an input step by step; values not set are empty, zero or false. */
    public static final class Builder {

        private WeekWeights twoWeeksAgo = WeekWeights.none();
        private WeekWeights lastWeek = WeekWeights.none();
        private WeekWeights thisWeek = WeekWeights.none();
        private OptionalDouble waistTwoWeeksAgo = OptionalDouble.empty();
        private OptionalDouble waistThisWeek = OptionalDouble.empty();
        private int foodLoggedDays;
        private int targetKcal;
        private int floorKcal;
        private boolean waiting;
        private double currentAverageKg;
        private double goalWeightKg;

        private Builder() {
        }

        public Builder weeks(WeekWeights weekTwoAgo, WeekWeights weekBefore, WeekWeights week) {
            this.twoWeeksAgo = weekTwoAgo;
            this.lastWeek = weekBefore;
            this.thisWeek = week;
            return this;
        }

        public Builder waist(OptionalDouble twoWeeksBefore, OptionalDouble latest) {
            this.waistTwoWeeksAgo = twoWeeksBefore;
            this.waistThisWeek = latest;
            return this;
        }

        public Builder foodLoggedDays(int days) {
            this.foodLoggedDays = days;
            return this;
        }

        public Builder targetKcal(int kcal) {
            this.targetKcal = kcal;
            return this;
        }

        public Builder floorKcal(int kcal) {
            this.floorKcal = kcal;
            return this;
        }

        public Builder waiting(boolean isWaiting) {
            this.waiting = isWaiting;
            return this;
        }

        public Builder currentAverageKg(double kg) {
            this.currentAverageKg = kg;
            return this;
        }

        public Builder goalWeightKg(double kg) {
            this.goalWeightKg = kg;
            return this;
        }

        public CheckInInput build() {
            return new CheckInInput(twoWeeksAgo, lastWeek, thisWeek, waistTwoWeeksAgo, waistThisWeek, foodLoggedDays,
                    targetKcal, floorKcal, waiting, currentAverageKg, goalWeightKg);
        }
    }
}
