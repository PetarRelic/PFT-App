package com.pftapp.adapters.persistence.stepsync;

import com.pftapp.application.account.UserId;
import com.pftapp.application.stepsync.StepSyncKey;
import com.pftapp.application.stepsync.StepSyncKeys;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

/** DAT-12: one key per user, under the label of the iPhone Shortcut. */
public class JdbcStepSyncKeys implements StepSyncKeys {

    static final String SHORTCUT_LABEL = "IPHONE_SHORTCUT";

    private static final RowMapper<StepSyncKey> KEY = (rs, row) -> new StepSyncKey(
            new UserId(rs.getObject("user_id", UUID.class)),
            rs.getString("key_hash"),
            rs.getTimestamp("created_at").toInstant(),
            Optional.ofNullable(rs.getTimestamp("last_used_at")).map(Timestamp::toInstant));

    private static final String COLUMNS = "SELECT user_id, key_hash, created_at, last_used_at FROM step_sync_key ";

    private final JdbcClient jdbc;

    public JdbcStepSyncKeys(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Optional<StepSyncKey> findFor(UserId userId) {
        return jdbc.sql(COLUMNS + "WHERE user_id = ? AND label = ?")
                .params(userId.value(), SHORTCUT_LABEL)
                .query(KEY)
                .optional();
    }

    @Override
    public Optional<StepSyncKey> findByHash(String keyHash) {
        return jdbc.sql(COLUMNS + "WHERE key_hash = ?").param(keyHash).query(KEY).optional();
    }

    @Override
    public void replace(StepSyncKey key) {
        jdbc.sql("""
                        INSERT INTO step_sync_key (id, user_id, label, key_hash, created_at, last_used_at)
                        VALUES (?, ?, ?, ?, ?, ?)
                        ON CONFLICT (user_id, label) DO UPDATE
                        SET key_hash = EXCLUDED.key_hash, created_at = EXCLUDED.created_at,
                            last_used_at = EXCLUDED.last_used_at""")
                .params(UUID.randomUUID(), key.userId().value(), SHORTCUT_LABEL, key.keyHash(),
                        Timestamp.from(key.createdAt()), key.lastUsedAt().map(Timestamp::from).orElse(null))
                .update();
    }

    @Override
    public void deleteFor(UserId userId) {
        jdbc.sql("DELETE FROM step_sync_key WHERE user_id = ? AND label = ?")
                .params(userId.value(), SHORTCUT_LABEL)
                .update();
    }

    @Override
    public void markUsed(String keyHash, Instant at) {
        jdbc.sql("UPDATE step_sync_key SET last_used_at = ? WHERE key_hash = ?")
                .params(Timestamp.from(at), keyHash)
                .update();
    }
}
