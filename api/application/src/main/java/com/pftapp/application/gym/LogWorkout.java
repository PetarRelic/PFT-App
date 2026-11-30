package com.pftapp.application.gym;

import com.pftapp.application.account.UserId;
import com.pftapp.domain.gym.LoggingWindow;
import com.pftapp.domain.gym.Workout;
import com.pftapp.domain.gym.WorkoutCheck;
import com.pftapp.domain.gym.WorkoutProblem;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

/**
 * GYM-03, GYM-07e, WRK-1 to WRK-6: saves a planned or own workout by its id. The server decides whether it is
 * late (GYM-03g) and whether it was in a deload week (GYM-04g).
 */
public class LogWorkout {

    private final GymData data;
    private final WorkoutStore workouts;

    public LogWorkout(GymData data, WorkoutStore workouts) {
        this.data = data;
        this.workouts = workouts;
    }

    public Workout save(UserId userId, Workout workout) {
        data.requireAccount(userId);
        refuseOtherUsersWorkout(userId, workout);

        Optional<Workout> existing = workouts.find(userId, workout.id());
        if (existing.isPresent() && !LoggingWindow.isOpen(existing.get().date(), data.today())) {
            return resendOf(existing.get(), workout);
        }
        refuseProblems(userId, workout);

        Workout marked = workout.markedAs(isLate(workout), isDeload(userId, workout));
        workouts.save(userId, marked);
        return marked;
    }

    private void refuseOtherUsersWorkout(UserId userId, Workout workout) {
        workouts.ownerOf(workout.id())
                .filter(owner -> !owner.equals(userId))
                .ifPresent(owner -> {
                    throw new WorkoutNotFoundException();
                });
    }

    /** GYM-03h, WRK-1: after the deadline only an unchanged copy may be sent again, for example by the sync. */
    private static Workout resendOf(Workout saved, Workout sent) {
        if (!saved.equals(sent.markedAs(saved.late(), saved.deload()))) {
            throw new WorkoutLockedException();
        }
        return saved;
    }

    private void refuseProblems(UserId userId, Workout workout) {
        WorkoutCheck check = new WorkoutCheck(data.directory(userId), data.clock().getZone());
        List<WorkoutProblem> problems = check.problems(workout, data.clock().instant());
        if (!problems.isEmpty()) {
            throw new WorkoutInvalidException(problems);
        }
    }

    private boolean isLate(Workout workout) {
        LocalDate finishedOn = LocalDate.ofInstant(workout.finishedAt(), data.clock().getZone());
        return LoggingWindow.isLate(workout.date(), finishedOn);
    }

    private boolean isDeload(UserId userId, Workout workout) {
        if (workout.isOwn()) {
            return false;
        }
        return data.loadIfComplete(userId)
                .map(gym -> gym.schedule().followPlan() && gym.calendar().isDeloadWeek(workout.date()))
                .orElse(false);
    }
}
