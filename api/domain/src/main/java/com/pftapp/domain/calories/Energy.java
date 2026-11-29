package com.pftapp.domain.calories;

/** Energy constants shared by the calorie rules. */
final class Energy {

    /** About 1 kg of body fat. */
    static final double KCAL_PER_KG_FAT = 7700;
    static final int DAYS_PER_WEEK = 7;

    private Energy() {
    }

    static double weeklyKgFromDailyKcal(double dailyKcal) {
        return dailyKcal * DAYS_PER_WEEK / KCAL_PER_KG_FAT;
    }

    static double dailyKcalFromWeeklyKg(double weeklyKg) {
        return weeklyKg * KCAL_PER_KG_FAT / DAYS_PER_WEEK;
    }
}
