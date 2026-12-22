package com.pftapp.domain.food;

/** UFD-1: where a my food's values came from. */
public enum MyFoodSource {
    SCAN,
    OFF,
    MANUAL,
    /** AIL-11: estimated by the AI and confirmed by the user. */
    AI_ESTIMATE
}
