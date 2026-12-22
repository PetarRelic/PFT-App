package com.pftapp.adapters.persistence.foodlog;

import com.pftapp.application.account.UserId;
import com.pftapp.application.foodlog.AiDailyUsage;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.time.LocalDate;

/** AI requests per user and day (AIL-8). One statement checks and counts, so requests at the same time can't pass the limit. */
public class JdbcAiDailyUsage implements AiDailyUsage {

    private final JdbcClient jdbc;

    public JdbcAiDailyUsage(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public boolean takeOne(UserId userId, LocalDate date, int limit) {
        int counted = jdbc.sql("""
                        INSERT INTO ai_daily_usage (user_id, usage_date, requests) VALUES (?, ?, 1)
                        ON CONFLICT (user_id, usage_date) DO UPDATE SET requests = ai_daily_usage.requests + 1
                            WHERE ai_daily_usage.requests < ?
                        """)
                .params(userId.value(), date, limit)
                .update();
        return counted == 1;
    }
}
