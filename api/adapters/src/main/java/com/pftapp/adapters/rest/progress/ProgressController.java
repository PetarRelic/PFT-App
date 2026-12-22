package com.pftapp.adapters.rest.progress;

import com.pftapp.adapters.rest.CurrentUser;
import com.pftapp.application.progress.AnswerCheckIn;
import com.pftapp.application.progress.ChartRange;
import com.pftapp.application.progress.LogDay;
import com.pftapp.application.progress.ShowProgress;
import com.pftapp.application.progress.ShowWeek;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

/** Weight, waist, steps and sleep, the trend, the weekly summary and the check-in (docs/specs/progress.md). */
@RestController
public class ProgressController {

    private final LogDay logDay;
    private final ShowProgress showProgress;
    private final ShowWeek showWeek;
    private final AnswerCheckIn answerCheckIn;

    public ProgressController(LogDay logDay, ShowProgress showProgress, ShowWeek showWeek, AnswerCheckIn answerCheckIn) {
        this.logDay = logDay;
        this.showProgress = showProgress;
        this.showWeek = showWeek;
        this.answerCheckIn = answerCheckIn;
    }

    @GetMapping("/api/progress")
    ProgressResponse progress(@AuthenticationPrincipal Jwt accessToken,
                              @RequestParam(defaultValue = "FOUR_WEEKS") ChartRange range) {
        return ProgressResponse.from(showProgress.overview(CurrentUser.of(accessToken), range));
    }

    @PutMapping("/api/progress/days/{date}")
    DayLogResponse saveDay(@AuthenticationPrincipal Jwt accessToken,
                           @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                           @RequestBody DayLogRequest request) {
        return DayLogResponse.from(logDay.save(CurrentUser.of(accessToken), request.toDomain(date)));
    }

    @PatchMapping("/api/progress/days/{date}")
    DayLogResponse changeDay(@AuthenticationPrincipal Jwt accessToken,
                             @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                             @RequestBody DayLogRequest request) {
        return DayLogResponse.from(logDay.change(CurrentUser.of(accessToken), request.toDomain(date)));
    }

    @DeleteMapping("/api/progress/days/{date}")
    ResponseEntity<Void> deleteDay(@AuthenticationPrincipal Jwt accessToken,
                                   @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        logDay.delete(CurrentUser.of(accessToken), date);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/progress/weeks/{weekStart}")
    WeekSummaryResponse week(@AuthenticationPrincipal Jwt accessToken,
                             @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate weekStart) {
        return WeekSummaryResponse.from(showWeek.summary(CurrentUser.of(accessToken), weekStart));
    }

    @PutMapping("/api/progress/check-in")
    CheckInResponse answer(@AuthenticationPrincipal Jwt accessToken, @RequestBody CheckInAnswerRequest request) {
        request.checkRequired();
        return CheckInResponse.from(answerCheckIn.answer(CurrentUser.of(accessToken), request.weekStart(), request.accept()));
    }
}
