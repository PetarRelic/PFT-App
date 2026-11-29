package com.pftapp.adapters.persistence.account;

import com.pftapp.application.account.LoginAttempts;
import com.pftapp.domain.account.EmailAddress;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;

public class JdbcLoginAttempts implements LoginAttempts {

    private final JdbcClient jdbc;

    public JdbcLoginAttempts(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<Instant> failuresSince(EmailAddress email, Instant since) {
        return jdbc.sql("SELECT failed_at FROM login_attempt WHERE email = ? AND failed_at >= ? ORDER BY failed_at")
                .params(email.value(), Timestamp.from(since))
                .query((rs, row) -> rs.getTimestamp("failed_at").toInstant())
                .list();
    }

    @Override
    public void recordFailure(EmailAddress email, Instant at) {
        jdbc.sql("INSERT INTO login_attempt (email, failed_at) VALUES (?, ?)")
                .params(email.value(), Timestamp.from(at))
                .update();
    }

    @Override
    public void clear(EmailAddress email) {
        jdbc.sql("DELETE FROM login_attempt WHERE email = ?").param(email.value()).update();
    }
}
