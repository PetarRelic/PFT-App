package com.pftapp.adapters.persistence.foodlog;

import com.pftapp.application.account.UserId;
import com.pftapp.application.foodlog.CachedDraft;
import com.pftapp.application.foodlog.DraftCache;
import com.pftapp.application.foodlog.DraftCacheKey;
import org.springframework.jdbc.core.simple.JdbcClient;
import tools.jackson.databind.json.JsonMapper;

import java.sql.Timestamp;
import java.util.List;
import java.util.Optional;

/** Each user's confirmed phrases (CCH-1 to CCH-6). */
public class JdbcDraftCache implements DraftCache {

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private final JdbcClient jdbc;

    public JdbcDraftCache(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Optional<CachedDraft> find(UserId userId, DraftCacheKey key) {
        return jdbc.sql("SELECT draft_rows, created_at FROM ai_draft_cache WHERE user_id = ? AND key_hash = ?")
                .params(userId.value(), key.hash())
                .query((rs, row) -> new CachedDraft(
                        List.of(JSON.readValue(rs.getString("draft_rows"), CachedDraft.Row[].class)),
                        rs.getTimestamp("created_at").toInstant()))
                .optional();
    }

    @Override
    public void save(UserId userId, DraftCacheKey key, CachedDraft draft) {
        jdbc.sql("""
                        INSERT INTO ai_draft_cache (user_id, key_hash, draft_rows, prompt_version, catalogue_version, created_at)
                        VALUES (?, ?, CAST(? AS JSONB), ?, ?, ?)
                        ON CONFLICT (user_id, key_hash) DO UPDATE
                            SET draft_rows = EXCLUDED.draft_rows, created_at = EXCLUDED.created_at
                        """)
                .params(userId.value(), key.hash(), JSON.writeValueAsString(draft.rows()), key.promptVersion(),
                        key.catalogueVersion(), Timestamp.from(draft.confirmedAt()))
                .update();
    }

    @Override
    public void delete(UserId userId, DraftCacheKey key) {
        jdbc.sql("DELETE FROM ai_draft_cache WHERE user_id = ? AND key_hash = ?").params(userId.value(), key.hash()).update();
    }
}
