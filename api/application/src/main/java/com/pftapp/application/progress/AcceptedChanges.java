package com.pftapp.application.progress;

import com.pftapp.application.account.UserId;
import com.pftapp.application.onboarding.CalorieAdjustments;

/** The accepted check-in calorie changes, for the targets (PROG-04b). */
public class AcceptedChanges implements CalorieAdjustments {

    private final PlanChangeStore store;

    public AcceptedChanges(PlanChangeStore store) {
        this.store = store;
    }

    @Override
    public int acceptedKcalChange(UserId userId) {
        return new PlanChanges(store.all(userId)).kcalChange();
    }
}
