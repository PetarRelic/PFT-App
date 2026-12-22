package com.pftapp.application.foodlog;

import com.pftapp.application.account.UserId;

import java.util.Optional;

/** Port: each user's confirmed phrases (CCH-1 to CCH-6). */
public interface DraftCache {

    Optional<CachedDraft> find(UserId userId, DraftCacheKey key);

    /** Replaces an older draft of the same phrase. */
    void save(UserId userId, DraftCacheKey key, CachedDraft draft);

    void delete(UserId userId, DraftCacheKey key);
}
