package com.pftapp.adapters.persistence.account;

import com.pftapp.application.account.UserId;
import com.pftapp.application.session.RefreshTokens;
import com.pftapp.application.session.StoredRefreshToken;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public class JdbcRefreshTokens implements RefreshTokens {

    private static final RowMapper<StoredRefreshToken> TOKEN = (rs, row) -> new StoredRefreshToken(
            rs.getString("token_hash"),
            new UserId(rs.getObject("user_id", UUID.class)),
            rs.getTimestamp("expires_at").toInstant(),
            Optional.ofNullable(rs.getTimestamp("used_at")).map(Timestamp::toInstant));

    private final JdbcClient jdbc;

    public JdbcRefreshTokens(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void save(StoredRefreshToken token) {
        jdbc.sql("INSERT INTO refresh_token (token_hash, user_id, expires_at, used_at) VALUES (?, ?, ?, ?)")
                .params(token.hash(), token.userId().value(), Timestamp.from(token.expiresAt()),
                        token.usedAt().map(Timestamp::from).orElse(null))
                .update();
    }

    @Override
    public Optional<StoredRefreshToken> findByHash(String hash) {
        return jdbc.sql("SELECT token_hash, user_id, expires_at, used_at FROM refresh_token WHERE token_hash = ?")
                .param(hash)
                .query(TOKEN)
                .optional();
    }

    @Override
    public boolean markUsed(String hash, Instant at) {
        int updated = jdbc.sql("UPDATE refresh_token SET used_at = ? WHERE token_hash = ? AND used_at IS NULL")
                .params(Timestamp.from(at), hash)
                .update();
        return updated == 1;
    }

    @Override
    public void delete(String hash) {
        jdbc.sql("DELETE FROM refresh_token WHERE token_hash = ?").param(hash).update();
    }

    @Override
    public void deleteAllFor(UserId userId) {
        jdbc.sql("DELETE FROM refresh_token WHERE user_id = ?").param(userId.value()).update();
    }
}
