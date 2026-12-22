package com.pftapp.adapters.persistence.progress;

import com.pftapp.application.account.UserId;
import com.pftapp.application.progress.DailyLogStore;
import com.pftapp.domain.progress.DayLog;
import com.pftapp.domain.progress.Sleep;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.List;
import java.util.OptionalDouble;
import java.util.OptionalInt;

/** Daily logs in the daily_log table, one row per user and day (DAT-6, DAT-14). */
public class JdbcDailyLogs implements DailyLogStore {

    private final JdbcClient jdbc;

    public JdbcDailyLogs(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<DayLog> all(UserId userId) {
        return jdbc.sql("""
                        SELECT log_date, weight_kg, waist_cm, steps, sleep_hours, sleep_quality FROM daily_log
                        WHERE user_id = ? ORDER BY log_date
                        """)
                .param(userId.value())
                .query((rs, row) -> new DayLog(rs.getObject("log_date", LocalDate.class), decimal(rs, "weight_kg"),
                        decimal(rs, "waist_cm"), whole(rs, "steps"),
                        new Sleep(decimal(rs, "sleep_hours"), whole(rs, "sleep_quality"))))
                .list();
    }

    @Override
    public void save(UserId userId, DayLog log) {
        jdbc.sql("""
                        INSERT INTO daily_log (user_id, log_date, weight_kg, waist_cm, steps, sleep_hours, sleep_quality)
                        VALUES (?, ?, ?, ?, ?, ?, ?)
                        ON CONFLICT (user_id, log_date) DO UPDATE
                        SET weight_kg = EXCLUDED.weight_kg, waist_cm = EXCLUDED.waist_cm, steps = EXCLUDED.steps,
                            sleep_hours = EXCLUDED.sleep_hours, sleep_quality = EXCLUDED.sleep_quality
                        """)
                .params(userId.value(), log.date(), nullable(log.weightKg()), nullable(log.waistCm()),
                        nullable(log.steps()), nullable(log.sleep().hours()), nullable(log.sleep().quality()))
                .update();
    }

    @Override
    public void delete(UserId userId, LocalDate date) {
        jdbc.sql("DELETE FROM daily_log WHERE user_id = ? AND log_date = ?").params(userId.value(), date).update();
    }

    private static BigDecimal nullable(OptionalDouble value) {
        return value.isPresent() ? BigDecimal.valueOf(value.getAsDouble()) : null;
    }

    private static Integer nullable(OptionalInt value) {
        return value.isPresent() ? value.getAsInt() : null;
    }

    private static OptionalDouble decimal(ResultSet rs, String column) throws SQLException {
        BigDecimal value = rs.getBigDecimal(column);
        return value == null ? OptionalDouble.empty() : OptionalDouble.of(value.doubleValue());
    }

    private static OptionalInt whole(ResultSet rs, String column) throws SQLException {
        int value = rs.getInt(column);
        return rs.wasNull() ? OptionalInt.empty() : OptionalInt.of(value);
    }
}
