package com.pftapp.application.gym;

import com.pftapp.application.account.InputProblem;
import com.pftapp.application.account.InvalidInputException;
import com.pftapp.application.account.UserId;
import com.pftapp.domain.gym.ScheduleCheck;
import com.pftapp.domain.gym.ScheduleConflict;
import com.pftapp.domain.gym.WeeklySplit;
import com.pftapp.domain.onboarding.TrainingChoice;

import java.time.DayOfWeek;
import java.util.HashSet;
import java.util.List;

/** GYM-06: the user picks other weekdays for the same number of training days; SPL-3 must hold. */
public class MoveTrainingDays {

    private final GymData data;
    private final TrainingScheduleStore schedules;
    private final WeeklySplit split = new WeeklySplit();
    private final ScheduleCheck check = new ScheduleCheck();

    public MoveTrainingDays(GymData data, TrainingScheduleStore schedules) {
        this.data = data;
        this.schedules = schedules;
    }

    public void move(UserId userId, List<DayOfWeek> days) {
        UserGym gym = data.load(userId);
        TrainingChoice training = gym.training();
        refuseWrongCount(days, training.daysPerWeek());

        int weekNumber = gym.calendar().weekNumber(data.today());
        List<ScheduleConflict> conflicts = check.conflicts(training.experience(),
                split.schedule(training.experience(), days, weekNumber));
        if (!conflicts.isEmpty()) {
            throw new ScheduleConflictException(conflicts);
        }
        schedules.save(userId, gym.schedule().withMovedDays(days));
    }

    private static void refuseWrongCount(List<DayOfWeek> days, int daysPerWeek) {
        boolean eachDayOnce = new HashSet<>(days).size() == days.size();
        if (days.size() != daysPerWeek || !eachDayOnce) {
            throw new InvalidInputException(List.of(InputProblem.length("trainingDays", daysPerWeek, daysPerWeek)));
        }
    }
}
