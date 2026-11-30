package com.pftapp.application.onboarding;

import com.pftapp.application.account.UserId;

/** Port: the sum of the user's accepted check-in calorie changes, added on top of CAL (PROG-04b, PROG-04e). */
public interface CalorieAdjustments {

    int acceptedKcalChange(UserId userId);
}
