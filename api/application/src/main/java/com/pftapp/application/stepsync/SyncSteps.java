package com.pftapp.application.stepsync;

import com.pftapp.application.account.UserId;
import com.pftapp.application.progress.DailyLogStore;
import com.pftapp.application.session.TokenHash;
import com.pftapp.domain.progress.DayLog;
import com.pftapp.domain.progress.DayLogCheck;
import com.pftapp.domain.stepsync.ReportedSteps;
import com.pftapp.domain.stepsync.SyncThrottle;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Optional;
import java.util.OptionalInt;

/** Saves the steps a phone sends with a step sync key into that day's log (SYNC-05 to SYNC-11). */
public class SyncSteps {

    private final StepSyncKeys keys;
    private final SyncRequests requests;
    private final DailyLogStore logs;
    private final Clock clock;
    private final SyncThrottle throttle = new SyncThrottle();
    private final DayLogCheck dayCheck = new DayLogCheck();

    public SyncSteps(StepSyncKeys keys, SyncRequests requests, DailyLogStore logs, Clock clock) {
        this.keys = keys;
        this.requests = requests;
        this.logs = logs;
        this.clock = clock;
    }

    /** Replaces that day's steps and keeps its weight and waist (SYNC-05, SYNC-08). Without a date, the day is today. */
    public DayLog sync(String key, Double reportedSteps, Optional<LocalDate> date) {
        StepSyncKey stored = findKey(key);
        Instant now = clock.instant();
        allowRequest(stored.keyHash(), now);
        LocalDate day = checkedDay(date.orElseGet(() -> LocalDate.now(clock)));
        int steps = checkedSteps(reportedSteps);
        DayLog saved = withSteps(existingDay(stored.userId(), day), steps);
        logs.save(stored.userId(), saved);
        keys.markUsed(stored.keyHash(), now);
        return saved;
    }

    private StepSyncKey findKey(String key) {
        if (key == null) {
            throw new StepSyncKeyInvalidException();
        }
        return keys.findByHash(TokenHash.of(key)).orElseThrow(StepSyncKeyInvalidException::new);
    }

    /** SYNC-11: every request with a valid key counts, accepted or not. */
    private void allowRequest(String keyHash, Instant now) {
        throttle.retryAfter(requests.since(keyHash, now.minus(SyncThrottle.WINDOW)), now).ifPresent(wait -> {
            throw new SyncRateLimitedException(wait);
        });
        requests.record(keyHash, now);
    }

    /** SYNC-07. */
    private LocalDate checkedDay(LocalDate day) {
        if (!dayCheck.isDateAllowed(day, LocalDate.now(clock))) {
            throw new SyncDateOutOfRangeException();
        }
        return day;
    }

    /** SYNC-09. */
    private static int checkedSteps(Double reported) {
        OptionalInt steps = reported == null ? OptionalInt.empty() : ReportedSteps.toWholeSteps(reported);
        return steps.orElseThrow(SyncStepsInvalidException::new);
    }

    private DayLog existingDay(UserId userId, LocalDate day) {
        return logs.all(userId).stream()
                .filter(log -> log.date().equals(day))
                .findFirst()
                .orElseGet(() -> DayLog.emptyOn(day));
    }

    private static DayLog withSteps(DayLog day, int steps) {
        return new DayLog(day.date(), day.weightKg(), day.waistCm(), OptionalInt.of(steps));
    }
}
