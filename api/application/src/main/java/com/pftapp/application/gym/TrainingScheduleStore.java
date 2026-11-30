package com.pftapp.application.gym;

import com.pftapp.application.account.UserId;

/** Port: moved training days and the follow-plan switch of each user. */
public interface TrainingScheduleStore {

    /** {@link TrainingSchedule#DEFAULT} when nothing was saved. */
    TrainingSchedule load(UserId userId);

    void save(UserId userId, TrainingSchedule schedule);
}
