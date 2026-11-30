package com.pftapp.application.gym;

import com.pftapp.application.account.UserId;

/** GYM-07g: switch the app's gym plan off or on. Logged workouts are kept either way. */
public class FollowPlan {

    private final GymData data;
    private final TrainingScheduleStore schedules;

    public FollowPlan(GymData data, TrainingScheduleStore schedules) {
        this.data = data;
        this.schedules = schedules;
    }

    public void set(UserId userId, boolean follow) {
        data.requireAccount(userId);
        schedules.save(userId, schedules.load(userId).withFollowPlan(follow));
    }
}
