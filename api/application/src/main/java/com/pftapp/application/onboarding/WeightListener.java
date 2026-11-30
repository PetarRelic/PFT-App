package com.pftapp.application.onboarding;

import com.pftapp.application.account.UserId;

import java.time.LocalDate;

/** Port: told when the questionnaire saves a weight, so it becomes that day's weight entry (LOG-3, LOG-4). */
public interface WeightListener {

    void weightSaved(UserId userId, LocalDate date, double weightKg);
}
