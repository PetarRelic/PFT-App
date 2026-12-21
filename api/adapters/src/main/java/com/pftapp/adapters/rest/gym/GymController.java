package com.pftapp.adapters.rest.gym;

import com.pftapp.adapters.rest.CurrentUser;
import com.pftapp.application.account.InputProblem;
import com.pftapp.application.account.InvalidInputException;
import com.pftapp.application.account.UserId;
import com.pftapp.application.gym.FollowPlan;
import com.pftapp.application.gym.GetWorkouts;
import com.pftapp.application.gym.LogWorkout;
import com.pftapp.application.gym.MoveTrainingDays;
import com.pftapp.application.gym.OwnExercises;
import com.pftapp.application.gym.ShowPlan;
import com.pftapp.domain.gym.Workout;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/** The gym plan, Today's workout, workout logging and own exercises (docs/specs/gym.md). */
@RestController
public class GymController {

    private static final int DEFAULT_LATEST = 10;
    private static final int MAX_LATEST = 50;

    private final ShowPlan showPlan;
    private final MoveTrainingDays moveTrainingDays;
    private final FollowPlan followPlan;
    private final LogWorkout logWorkout;
    private final GetWorkouts getWorkouts;
    private final OwnExercises ownExercises;
    private final Clock clock;

    public GymController(ShowPlan showPlan, MoveTrainingDays moveTrainingDays, FollowPlan followPlan, LogWorkout logWorkout,
                         GetWorkouts getWorkouts, OwnExercises ownExercises, Clock clock) {
        this.showPlan = showPlan;
        this.moveTrainingDays = moveTrainingDays;
        this.followPlan = followPlan;
        this.logWorkout = logWorkout;
        this.getWorkouts = getWorkouts;
        this.ownExercises = ownExercises;
        this.clock = clock;
    }

    @GetMapping("/api/plan/week")
    WeekPlanResponse week(@AuthenticationPrincipal Jwt accessToken,
                          @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        LocalDate day = date == null ? LocalDate.now(clock) : date;
        return WeekPlanResponse.from(showPlan.week(CurrentUser.of(accessToken), day));
    }

    @GetMapping("/api/plan/today")
    TodayResponse today(@AuthenticationPrincipal Jwt accessToken) {
        return TodayResponse.from(showPlan.today(CurrentUser.of(accessToken)));
    }

    @PutMapping("/api/plan/schedule")
    WeekPlanResponse moveDays(@AuthenticationPrincipal Jwt accessToken, @RequestBody ScheduleRequest request) {
        UserId user = CurrentUser.of(accessToken);
        moveTrainingDays.move(user, request.days());
        return WeekPlanResponse.from(showPlan.week(user, LocalDate.now(clock)));
    }

    @PutMapping("/api/plan/follow")
    WeekPlanResponse follow(@AuthenticationPrincipal Jwt accessToken, @RequestBody FollowPlanRequest request) {
        UserId user = CurrentUser.of(accessToken);
        followPlan.set(user, request.follow());
        return WeekPlanResponse.from(showPlan.week(user, LocalDate.now(clock)));
    }

    @GetMapping("/api/plan/sessions/{date}/exercises/{position}/alternatives")
    List<PlannedExerciseResponse> swapOptions(@AuthenticationPrincipal Jwt accessToken,
                                              @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                                              @PathVariable int position) {
        return showPlan.swapOptions(CurrentUser.of(accessToken), date, position).stream()
                .map(PlannedExerciseResponse::from)
                .toList();
    }

    @GetMapping("/api/exercises")
    List<ExerciseItemResponse> exercises(@AuthenticationPrincipal Jwt accessToken) {
        return ownExercises.list(CurrentUser.of(accessToken)).stream().map(ExerciseItemResponse::from).toList();
    }

    @PostMapping("/api/exercises")
    ExerciseItemResponse createOwnExercise(@AuthenticationPrincipal Jwt accessToken, @RequestBody OwnExerciseRequest request) {
        request.checkRequired();
        return ExerciseItemResponse.from(ownExercises.createOwn(CurrentUser.of(accessToken), request.name(), request.bodyweight()));
    }

    @GetMapping("/api/exercises/{exerciseId}/last-result")
    LastResultResponse lastResult(@AuthenticationPrincipal Jwt accessToken, @PathVariable String exerciseId) {
        return new LastResultResponse(ownExercises.lastResult(CurrentUser.of(accessToken), exerciseId)
                .map(ExerciseResultResponse::from)
                .orElse(null));
    }

    @GetMapping("/api/workouts")
    List<WorkoutResponse> workouts(@AuthenticationPrincipal Jwt accessToken,
                                   @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                   @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                   @RequestParam(required = false) Integer latest) {
        UserId user = CurrentUser.of(accessToken);
        List<Workout> found;
        if (from == null && to == null) {
            found = getWorkouts.recent(user, latestCount(latest));
        } else if (from == null || to == null) {
            throw new InvalidInputException(List.of(InputProblem.required(from == null ? "from" : "to")));
        } else {
            found = getWorkouts.between(user, from, to);
        }
        return found.stream().map(WorkoutResponse::from).toList();
    }

    @GetMapping("/api/workouts/{workoutId}")
    WorkoutResponse workout(@AuthenticationPrincipal Jwt accessToken, @PathVariable UUID workoutId) {
        return WorkoutResponse.from(getWorkouts.one(CurrentUser.of(accessToken), workoutId));
    }

    @PutMapping("/api/workouts/{workoutId}")
    WorkoutResponse saveWorkout(@AuthenticationPrincipal Jwt accessToken, @PathVariable UUID workoutId,
                                @RequestBody WorkoutRequest request) {
        return WorkoutResponse.from(logWorkout.save(CurrentUser.of(accessToken), request.toDomain(workoutId)));
    }

    private static int latestCount(Integer latest) {
        if (latest == null) {
            return DEFAULT_LATEST;
        }
        if (latest < 1 || latest > MAX_LATEST) {
            throw new InvalidInputException(List.of(InputProblem.length("latest", 1, MAX_LATEST)));
        }
        return latest;
    }
}
