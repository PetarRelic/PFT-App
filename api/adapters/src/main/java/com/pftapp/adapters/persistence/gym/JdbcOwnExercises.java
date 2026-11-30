package com.pftapp.adapters.persistence.gym;

import com.pftapp.application.account.UserId;
import com.pftapp.application.gym.OwnExercise;
import com.pftapp.application.gym.OwnExerciseStore;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.util.List;
import java.util.UUID;

public class JdbcOwnExercises implements OwnExerciseStore {

    private final JdbcClient jdbc;

    public JdbcOwnExercises(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<OwnExercise> all(UserId userId) {
        return jdbc.sql("SELECT id, name, bodyweight FROM own_exercise WHERE user_id = ? ORDER BY added")
                .param(userId.value())
                .query((rs, row) -> new OwnExercise(rs.getObject("id", UUID.class), rs.getString("name"),
                        rs.getBoolean("bodyweight")))
                .list();
    }

    @Override
    public void save(UserId userId, OwnExercise exercise) {
        jdbc.sql("INSERT INTO own_exercise (id, user_id, name, bodyweight) VALUES (?, ?, ?, ?)")
                .params(exercise.id(), userId.value(), exercise.name(), exercise.bodyweight())
                .update();
    }
}
