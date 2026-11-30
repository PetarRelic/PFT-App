package com.pftapp.application.progress;

import com.pftapp.application.account.AccountNotFoundException;
import com.pftapp.application.account.UserAccounts;
import com.pftapp.application.account.UserId;
import com.pftapp.application.onboarding.AnswersStore;
import com.pftapp.application.onboarding.StepMissingException;
import com.pftapp.domain.onboarding.Answers;
import com.pftapp.domain.onboarding.OnboardingStep;
import com.pftapp.domain.onboarding.PlanTargets;
import com.pftapp.domain.onboarding.TargetsCalculator;
import com.pftapp.domain.progress.CheckIn;
import com.pftapp.domain.progress.CheckInInput;
import com.pftapp.domain.progress.CheckInRules;
import com.pftapp.domain.progress.LogHistory;
import com.pftapp.domain.progress.StepTarget;
import com.pftapp.domain.progress.WeekLog;
import com.pftapp.domain.progress.Weeks;

import java.time.Clock;
import java.time.LocalDate;
import java.util.Optional;

/** Loads what the progress use cases need about one user, and works out the weekly check-in. */
public class ProgressData {

    private final UserAccounts accounts;
    private final AnswersStore answers;
    private final DailyLogStore logs;
    private final PlanChangeStore changes;
    private final FoodLog foodLog;
    private final Clock clock;
    private final TargetsCalculator calculator = new TargetsCalculator();
    private final CheckInRules rules = new CheckInRules();

    public ProgressData(UserAccounts accounts, AnswersStore answers, DailyLogStore logs, PlanChangeStore changes,
                        FoodLog foodLog, Clock clock) {
        this.accounts = accounts;
        this.answers = answers;
        this.logs = logs;
        this.changes = changes;
        this.foodLog = foodLog;
        this.clock = clock;
    }

    /** The questionnaire must be complete (PRF-00f). */
    UserProgress load(UserId userId) {
        accounts.findById(userId).orElseThrow(AccountNotFoundException::new);
        Answers userAnswers = answers.load(userId);
        if (!userAnswers.isComplete()) {
            throw new StepMissingException(OnboardingStep.SUMMARY);
        }
        return new UserProgress(userAnswers, new LogHistory(logs.all(userId)), new PlanChanges(changes.all(userId)));
    }

    LocalDate today() {
        return LocalDate.now(clock);
    }

    Clock clock() {
        return clock;
    }

    /** PROG-03a: the last finished week, when it is not before the first week with an entry. */
    Optional<LocalDate> lastFinishedWeek(LogHistory history) {
        LocalDate lastFinished = Weeks.lastFinished(today());
        return history.firstWeek().filter(first -> !lastFinished.isBefore(first)).map(first -> lastFinished);
    }

    /** PROG-04b: the targets with this sum of accepted calorie changes. */
    PlanTargets targets(Answers userAnswers, int kcalChange) {
        return calculator.calculate(userAnswers, userAnswers.planDate().orElseThrow(), kcalChange);
    }

    /** CHK-1 to CHK-7 for the last finished week. The week's own answer is left out, so it shows what was suggested. */
    Optional<CheckInView> checkIn(UserId userId, UserProgress progress) {
        return lastFinishedWeek(progress.history()).map(week -> checkIn(userId, progress, week));
    }

    private CheckInView checkIn(UserId userId, UserProgress progress, LocalDate week) {
        PlanChanges before = progress.changes().withoutAnswerFor(week);
        boolean waiting = before.waitingAt(week, clock.getZone());
        int targetBefore = targets(progress.answers(), before.kcalChange()).targetKcal();
        CheckIn checkIn = rules.evaluate(input(userId, progress, week, targetBefore, waiting));

        Optional<SuggestedChange> suggestion = checkIn.suggestsChange()
                ? Optional.of(new SuggestedChange(checkIn.kcalChange(), checkIn.stepChange(),
                        targets(progress.answers(), before.kcalChange() + checkIn.kcalChange()).targetKcal(),
                        StepTarget.withBonus(before.stepBonus() + checkIn.stepChange())))
                : Optional.empty();
        Optional<Boolean> accepted = progress.changes().answerFor(week).map(PlanChange::accepted);
        Optional<NewWeight> newWeight = progress.changes().newWeightFor(week).map(change -> new NewWeight(
                change.weightKg().orElseThrow(), targets(progress.answers(), progress.changes().kcalChange()).targetKcal()));
        return new CheckInView(week, checkIn, waiting, suggestion, accepted, newWeight);
    }

    private CheckInInput input(UserId userId, UserProgress progress, LocalDate week, int targetKcal, boolean waiting) {
        LogHistory history = progress.history();
        WeekLog twoWeeksAgo = history.week(week.minusWeeks(2));
        WeekLog thisWeek = history.week(week);
        return CheckInInput.builder()
                .weeks(twoWeeksAgo.weights(), history.week(week.minusWeeks(1)).weights(), thisWeek.weights())
                .waist(twoWeeksAgo.latestWaistCm(), thisWeek.latestWaistCm())
                .foodLoggedDays(foodLog.daysLogged(userId, week, week.plusDays(6)))
                .targetKcal(targetKcal)
                .floorKcal(progress.body().sex().calorieFloorKcal())
                .waiting(waiting)
                .currentAverageKg(history.currentAverage(today()).orElse(Double.MAX_VALUE))
                .goalWeightKg(progress.goalWeightKg())
                .build();
    }
}
