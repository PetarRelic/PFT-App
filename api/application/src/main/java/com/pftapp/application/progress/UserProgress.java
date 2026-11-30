package com.pftapp.application.progress;

import com.pftapp.domain.onboarding.Answers;
import com.pftapp.domain.onboarding.BodyData;
import com.pftapp.domain.progress.LogHistory;

/** One user's answers, daily logs and plan changes. */
record UserProgress(Answers answers, LogHistory history, PlanChanges changes) {

    BodyData body() {
        return answers.body().orElseThrow();
    }

    double goalWeightKg() {
        return answers.goal().orElseThrow().goalWeightKg();
    }
}
