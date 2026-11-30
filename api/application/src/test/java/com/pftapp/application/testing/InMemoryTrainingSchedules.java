package com.pftapp.application.testing;

import com.pftapp.application.account.UserId;
import com.pftapp.application.gym.TrainingSchedule;
import com.pftapp.application.gym.TrainingScheduleStore;

import java.util.HashMap;
import java.util.Map;

public class InMemoryTrainingSchedules implements TrainingScheduleStore {

    private final Map<UserId, TrainingSchedule> schedules = new HashMap<>();

    @Override
    public TrainingSchedule load(UserId userId) {
        return schedules.getOrDefault(userId, TrainingSchedule.DEFAULT);
    }

    @Override
    public void save(UserId userId, TrainingSchedule schedule) {
        schedules.put(userId, schedule);
    }
}
