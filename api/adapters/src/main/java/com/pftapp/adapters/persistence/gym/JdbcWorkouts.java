package com.pftapp.adapters.persistence.gym;

import com.pftapp.application.account.UserId;
import com.pftapp.application.gym.WorkoutStore;
import com.pftapp.domain.gym.SessionType;
import com.pftapp.domain.gym.Workout;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.sql.Date;
import java.sql.Timestamp;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Workouts in one row each, with the exercises as JSON (DAT-4). Saving the same id replaces the row (WRK-1). */
public class JdbcWorkouts implements WorkoutStore {

    private static final RowMapper<Workout> WORKOUT = (rs, row) -> new Workout(
            rs.getObject("id", UUID.class),
            rs.getDate("session_date").toLocalDate(),
            Optional.ofNullable(rs.getString("session_type")).map(SessionType::valueOf),
            rs.getTimestamp("finished_at").toInstant(),
            rs.getBoolean("late"),
            rs.getBoolean("deload"),
            WorkoutExercisesJson.read(rs.getString("exercises")));

    private static final String COLUMNS = "id, session_date, session_type, finished_at, late, deload, exercises";

    private final JdbcClient jdbc;

    public JdbcWorkouts(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Optional<UserId> ownerOf(UUID workoutId) {
        return jdbc.sql("SELECT user_id FROM workout WHERE id = ?")
                .param(workoutId)
                .query((rs, row) -> new UserId(rs.getObject("user_id", UUID.class)))
                .optional();
    }

    @Override
    public Optional<Workout> find(UserId userId, UUID workoutId) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM workout WHERE id = ? AND user_id = ?")
                .params(workoutId, userId.value())
                .query(WORKOUT)
                .optional();
    }

    @Override
    public List<Workout> all(UserId userId) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM workout WHERE user_id = ? ORDER BY session_date, finished_at")
                .param(userId.value())
                .query(WORKOUT)
                .list();
    }

    @Override
    public void save(UserId userId, Workout workout) {
        jdbc.sql("""
                        INSERT INTO workout (id, user_id, session_date, session_type, finished_at, late, deload, exercises)
                        VALUES (?, ?, ?, ?, ?, ?, ?, CAST(? AS JSONB))
                        ON CONFLICT (id) DO UPDATE SET session_date = EXCLUDED.session_date,
                            session_type = EXCLUDED.session_type, finished_at = EXCLUDED.finished_at,
                            late = EXCLUDED.late, deload = EXCLUDED.deload, exercises = EXCLUDED.exercises
                        WHERE workout.user_id = EXCLUDED.user_id
                        """)
                .params(workout.id(), userId.value(), Date.valueOf(workout.date()),
                        workout.sessionType().map(SessionType::name).orElse(null), Timestamp.from(workout.finishedAt()),
                        workout.late(), workout.deload(), WorkoutExercisesJson.write(workout.exercises()))
                .update();
    }
}
