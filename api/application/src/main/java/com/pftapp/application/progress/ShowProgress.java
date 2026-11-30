package com.pftapp.application.progress;

import com.pftapp.application.account.UserId;
import com.pftapp.domain.progress.LogHistory;
import com.pftapp.domain.progress.StepTarget;

import java.time.LocalDate;

/** The Progress tab and the Today cards: chart, tiles, waist reminder, targets and check-in (PROG-02, PROG-04, PROG-05b). */
public class ShowProgress {

    private final ProgressData data;

    public ShowProgress(ProgressData data) {
        this.data = data;
    }

    public ProgressView overview(UserId userId, ChartRange range) {
        UserProgress progress = data.load(userId);
        LogHistory history = progress.history();
        LocalDate today = data.today();
        return new ProgressView(
                today,
                range,
                progress.goalWeightKg(),
                history.chartDays(range.firstDay(today), today),
                history.latestWeight(),
                history.currentAverage(today),
                history.sinceStart(today),
                history.rateKgPerWeek(today),
                history.waistChange(),
                history.waistDue(today),
                StepTarget.withBonus(progress.changes().stepBonus()),
                data.targets(progress.answers(), progress.changes().kcalChange()).targetKcal(),
                history.firstWeek(),
                data.lastFinishedWeek(history),
                data.checkIn(userId, progress));
    }
}
