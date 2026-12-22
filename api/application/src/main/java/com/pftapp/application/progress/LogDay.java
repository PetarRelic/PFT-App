package com.pftapp.application.progress;

import com.pftapp.application.account.UserId;
import com.pftapp.application.onboarding.AnswersStore;
import com.pftapp.domain.onboarding.BodyData;
import com.pftapp.domain.progress.DayLog;
import com.pftapp.domain.progress.DayLogCheck;
import com.pftapp.domain.progress.LogHistory;
import com.pftapp.domain.progress.LogProblem;
import com.pftapp.domain.progress.NewWeightRule;
import com.pftapp.domain.progress.Weeks;

import java.time.LocalDate;
import java.util.List;
import java.util.OptionalDouble;

/** Saves or deletes one day's log (PROG-01, PROG-05a, LOG-1, LOG-2, LOG-6, SLP-01), then applies a new profile weight (CHK-7). */
public class LogDay {

    private final ProgressData data;
    private final DailyLogStore logs;
    private final AnswersStore answers;
    private final PlanChangeStore changes;
    private final DayLogCheck check = new DayLogCheck();
    private final NewWeightRule newWeightRule = new NewWeightRule();

    public LogDay(ProgressData data, DailyLogStore logs, AnswersStore answers, PlanChangeStore changes) {
        this.data = data;
        this.logs = logs;
        this.answers = answers;
        this.changes = changes;
    }

    /** Creates or replaces the day; values left out are removed (LOG-1). */
    public DayLog save(UserId userId, DayLog log) {
        data.load(userId);
        DayLog checked = checked(log);
        store(userId, checked, checked);
        return checked;
    }

    /** LOG-6: changes the values given and keeps the day's others. */
    public DayLog change(UserId userId, DayLog change) {
        LogHistory history = data.load(userId).history();
        DayLog checked = checked(change);
        DayLog changed = history.on(change.date()).orElseGet(() -> DayLog.emptyOn(change.date())).changedBy(checked);
        store(userId, changed, checked);
        return changed;
    }

    private DayLog checked(DayLog log) {
        DayLog rounded = log.rounded();
        List<LogProblem> problems = check.problems(rounded, data.today());
        if (!problems.isEmpty()) {
            throw new LogInvalidException(problems);
        }
        return rounded;
    }

    /** A weight among the values the user sent may move the profile weight (CHK-7). */
    private void store(UserId userId, DayLog day, DayLog sent) {
        logs.save(userId, day);
        if (sent.weightKg().isPresent()) {
            applyNewWeight(userId);
        }
    }

    /** PROG-01c. */
    public void delete(UserId userId, LocalDate date) {
        data.load(userId);
        if (!check.isDateAllowed(date, data.today())) {
            throw new LogInvalidException(List.of(LogProblem.dateOutOfRange()));
        }
        logs.delete(userId, date);
    }

    /** CHK-7, CHK-8: once per week, when the last finished week's average is 2 kg or more under the profile weight. */
    private void applyNewWeight(UserId userId) {
        UserProgress progress = data.load(userId);
        LocalDate week = Weeks.lastFinished(data.today());
        if (progress.changes().newWeightFor(week).isPresent()) {
            return;
        }
        BodyData body = progress.body();
        OptionalDouble newWeight = newWeightRule.newProfileWeight(body.weightKg(), progress.history().week(week).weights(),
                progress.goalWeightKg());
        if (newWeight.isPresent()) {
            BodyData lighter = new BodyData(body.sex(), body.birthDate(), body.heightCm(), newWeight.getAsDouble(),
                    body.activityLevel());
            answers.save(userId, progress.answers().withBody(lighter));
            changes.save(userId, PlanChange.newWeight(week, newWeight.getAsDouble(), data.clock().instant()));
        }
    }
}
