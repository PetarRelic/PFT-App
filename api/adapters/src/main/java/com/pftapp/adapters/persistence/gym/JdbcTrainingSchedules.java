package com.pftapp.adapters.persistence.gym;

import com.pftapp.application.account.UserId;
import com.pftapp.application.gym.TrainingSchedule;
import com.pftapp.application.gym.TrainingScheduleStore;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.time.DayOfWeek;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

/** Moved training days as comma-separated weekday names, and the follow-plan switch. */
public class JdbcTrainingSchedules implements TrainingScheduleStore {

    private final JdbcClient jdbc;

    public JdbcTrainingSchedules(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public TrainingSchedule load(UserId userId) {
        return jdbc.sql("SELECT moved_days, follow_plan FROM training_schedule WHERE user_id = ?")
                .param(userId.value())
                .query((rs, row) -> new TrainingSchedule(days(rs.getString("moved_days")), rs.getBoolean("follow_plan")))
                .optional()
                .orElse(TrainingSchedule.DEFAULT);
    }

    @Override
    public void save(UserId userId, TrainingSchedule schedule) {
        jdbc.sql("""
                        INSERT INTO training_schedule (user_id, moved_days, follow_plan) VALUES (?, ?, ?)
                        ON CONFLICT (user_id) DO UPDATE SET moved_days = EXCLUDED.moved_days, follow_plan = EXCLUDED.follow_plan
                        """)
                .params(userId.value(), text(schedule.movedDays()), schedule.followPlan())
                .update();
    }

    private static String text(List<DayOfWeek> days) {
        return days.stream().map(DayOfWeek::name).collect(Collectors.joining(","));
    }

    private static List<DayOfWeek> days(String text) {
        return Arrays.stream(text.split(",")).filter(name -> !name.isBlank()).map(DayOfWeek::valueOf).toList();
    }
}
