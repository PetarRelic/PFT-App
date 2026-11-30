package com.pftapp.adapters.persistence.meals;

import com.pftapp.application.account.UserId;
import com.pftapp.application.meals.FoodDayStore;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.sql.Date;
import java.time.LocalDate;
import java.util.Optional;

/** Days that have had entries (DAT-9, MEAL-10b). The first mark of a day stays. */
public class JdbcFoodDays implements FoodDayStore {

    private final JdbcClient jdbc;

    public JdbcFoodDays(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Optional<Boolean> filledFromTemplate(UserId userId, LocalDate date) {
        return jdbc.sql("SELECT from_template FROM food_day WHERE user_id = ? AND day_date = ?")
                .params(userId.value(), Date.valueOf(date))
                .query(Boolean.class)
                .optional();
    }

    @Override
    public void markStarted(UserId userId, LocalDate date, boolean fromTemplate) {
        jdbc.sql("INSERT INTO food_day (user_id, day_date, from_template) VALUES (?, ?, ?) ON CONFLICT DO NOTHING")
                .params(userId.value(), Date.valueOf(date), fromTemplate)
                .update();
    }
}
