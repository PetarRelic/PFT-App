package com.pftapp.adapters.persistence.account;

import com.pftapp.application.account.EmailTakenException;
import com.pftapp.application.account.UserAccount;
import com.pftapp.application.account.UserAccounts;
import com.pftapp.application.account.UserId;
import com.pftapp.domain.account.EmailAddress;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public class JdbcUserAccounts implements UserAccounts {

    private static final RowMapper<UserAccount> ACCOUNT = (rs, row) -> new UserAccount(
            new UserId(rs.getObject("id", UUID.class)),
            new EmailAddress(rs.getString("email")),
            rs.getString("password_hash"),
            rs.getTimestamp("created_at").toInstant());

    private final JdbcClient jdbc;

    public JdbcUserAccounts(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public UserAccount create(EmailAddress email, String passwordHash, Instant createdAt) {
        UserAccount account = new UserAccount(new UserId(UUID.randomUUID()), email, passwordHash, createdAt);
        try {
            jdbc.sql("INSERT INTO user_account (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)")
                    .params(account.id().value(), email.value(), passwordHash, Timestamp.from(createdAt))
                    .update();
        } catch (DuplicateKeyException e) {
            throw new EmailTakenException();
        }
        return account;
    }

    @Override
    public Optional<UserAccount> findByEmail(EmailAddress email) {
        return jdbc.sql("SELECT id, email, password_hash, created_at FROM user_account WHERE email = ?")
                .param(email.value())
                .query(ACCOUNT)
                .optional();
    }

    @Override
    public Optional<UserAccount> findById(UserId id) {
        return jdbc.sql("SELECT id, email, password_hash, created_at FROM user_account WHERE id = ?")
                .param(id.value())
                .query(ACCOUNT)
                .optional();
    }

    @Override
    public void delete(UserId id) {
        jdbc.sql("DELETE FROM user_account WHERE id = ?").param(id.value()).update();
    }
}
