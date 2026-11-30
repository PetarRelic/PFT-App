package com.pftapp.domain.gym;

/** Movement slots of the session templates (SPL-4). Each exercise fills one slot (CAT-4). */
public enum Slot {
    SQUAT(true),
    HINGE(true),
    SINGLE_LEG(true),
    QUAD_ISOLATION(true),
    HAMSTRING_CURL(true),
    CALVES(true),
    HORIZONTAL_PUSH(false),
    HORIZONTAL_PULL(false),
    VERTICAL_PUSH(false),
    VERTICAL_PULL(false),
    INCLINE_PUSH(false),
    LATERAL_RAISE(false),
    REAR_DELT(false),
    BICEPS(false),
    TRICEPS(false),
    BACK_EXTENSION(false),
    CORE(false);

    private final boolean lowerBody;

    Slot(boolean lowerBody) {
        this.lowerBody = lowerBody;
    }

    public boolean isLowerBody() {
        return lowerBody;
    }
}
