package com.pftapp.domain.profile;

/** Used only for the BMR constant (CAL-1) and the calorie floor (CAL-4). */
public enum Sex {
    MALE(5, 1500),
    FEMALE(-161, 1200);

    private final int bmrConstant;
    private final int calorieFloorKcal;

    Sex(int bmrConstant, int calorieFloorKcal) {
        this.bmrConstant = bmrConstant;
        this.calorieFloorKcal = calorieFloorKcal;
    }

    public int bmrConstant() {
        return bmrConstant;
    }

    public int calorieFloorKcal() {
        return calorieFloorKcal;
    }
}
